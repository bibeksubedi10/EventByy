
import crypto from 'crypto';

// Generate an HMAC-SHA256 signature using the eSewa secret key.
export const generateEsewaSignature = (message) => {
  const secretKey = process.env.ESEWA_SECRET_KEY;

  if (!secretKey) {
    throw new Error('eSewa secret key is not configured.');
  }

  return crypto
    .createHmac('sha256', secretKey)
    .update(message)
    .digest('base64');
};

// Build the exact message specified by eSewa's signed_field_names.
export function buildEsewaSignatureMessage(fields, signedFieldNames) {
  const names = String(signedFieldNames || '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);

  if (!names.length) {
    throw new Error('Missing signed field names.');
  }

  return names.map((name) => {
    if (fields[name] === undefined || fields[name] === null) {
      throw new Error(`Missing signed field: ${name}`);
    }

    return `${name}=${fields[name]}`;
  }).join(',');
}

// Verify the signature returned in eSewa's Base64 callback data.
export function verifyEsewaCallback(fields) {
  if (!fields?.signature || !fields?.signed_field_names) {
    return false;
  }

  try {
    const message = buildEsewaSignatureMessage(
      fields,
      fields.signed_field_names
    );

    const expected = Buffer.from(
      generateEsewaSignature(message),
      'base64'
    );

    const received = Buffer.from(fields.signature, 'base64');

    return (
      expected.length === received.length &&
      crypto.timingSafeEqual(expected, received)
    );
  } catch {
    return false;
  }
}

// Decode the Base64 callback payload returned by eSewa.
export function decodeEsewaCallback(data) {
  if (!data) {
    throw new Error('Missing eSewa callback data.');
  }

  const decoded = Buffer.from(data, 'base64').toString('utf8');
  return JSON.parse(decoded);
}

// Ask eSewa directly whether a transaction was completed.
export async function checkEsewaTransactionStatus({
  transactionUuid,
  totalAmount,
}) {
  const statusUrl = process.env.ESEWA_STATUS_URL;
  const productCode = process.env.ESEWA_MERCHANT_CODE;

  if (!statusUrl || !productCode) {
    throw new Error('eSewa status-check configuration is incomplete.');
  }

  const url = new URL(statusUrl);

  url.searchParams.set('product_code', productCode);
  url.searchParams.set('total_amount', Number(totalAmount).toFixed(2));
  url.searchParams.set('transaction_uuid', transactionUuid);

  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(`eSewa status check failed with HTTP ${response.status}.`);
  }

  try {
    return JSON.parse(responseText);
  } catch {
    throw new Error('eSewa returned an invalid status response.');
  }
}
