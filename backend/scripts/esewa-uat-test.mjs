// eSewa UAT sandbox verification tool.
//
//   npm run esewa:test                              -> writes scripts/esewa-uat-test.html
//   npm run esewa:test -- --status <uuid> <amount>  -> asks eSewa for a transaction's status
//
// Registers a fresh NPR 150 transaction with eSewa server-side, then writes a
// page whose button opens the local checkout bridge (backend must be running).
// Log in with the published test credentials (ePay UAT wallet):
//   eSewa ID: 9711111111 / 9711111112 / 9711111113  Password: Nepal@123  Token: 123456
//   (the 9806800001-0005 series is for the newer SDK environment, not this wallet)
import 'dotenv/config'
import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { generateEsewaSignature, buildEsewaSignatureMessage, checkEsewaTransactionStatus } from '../src/utils/esewa.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const args = process.argv.slice(2)
if (args[0] === '--status') {
  const [, uuid, amount] = args
  if (!uuid || !amount) {
    console.error('Usage: npm run esewa:test -- --status <transaction_uuid> <total_amount>')
    process.exit(1)
  }
  const result = await checkEsewaTransactionStatus({ transactionUuid: uuid, totalAmount: amount })
  console.log('eSewa status:', JSON.stringify(result, null, 2))
  process.exit(0)
}

const secret = process.env.ESEWA_SECRET_KEY
const productCode = process.env.ESEWA_MERCHANT_CODE || 'EPAYTEST'
const paymentUrl = process.env.ESEWA_PAYMENT_URL || 'https://rc.esewa.com.np/api/epay/main/v2/form'
const apiBase = (process.env.API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '')

if (!secret) {
  console.error('ESEWA_SECRET_KEY is not set in backend/.env')
  process.exit(1)
}

const amount = '150'
const transactionUuid = crypto.randomUUID()

const paymentData = {
  amount,
  tax_amount: '0',
  total_amount: amount,
  transaction_uuid: transactionUuid,
  product_code: productCode,
  product_service_charge: '0',
  product_delivery_charge: '0',
  success_url: `${apiBase}/api/payments/esewa/success`,
  failure_url: `${apiBase}/api/payments/esewa/failure?transaction_uuid=${encodeURIComponent(transactionUuid)}`,
  signed_field_names: 'total_amount,transaction_uuid,product_code',
}
paymentData.signature = generateEsewaSignature(
  buildEsewaSignatureMessage(paymentData, paymentData.signed_field_names)
)

const formResponse = await fetch(paymentUrl, {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(paymentData).toString(),
  redirect: 'manual',
  signal: AbortSignal.timeout(15000),
})
const location = formResponse.headers.get('location')
if (!(formResponse.status >= 300 && formResponse.status < 400 && location)) {
  console.error(`eSewa rejected the form (HTTP ${formResponse.status}):`, await formResponse.text())
  process.exit(1)
}
const bookingId = new URL(location).searchParams.get('bookingId')
const checkoutUrl = `${apiBase}/epay?bookingId=${encodeURIComponent(bookingId)}`

const out = path.join(__dirname, 'esewa-uat-test.html')
fs.writeFileSync(out, `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>EventBy eSewa UAT test</title></head>
<body style="font-family:sans-serif;max-width:640px;margin:40px auto">
  <h2>EventBy &mdash; eSewa UAT payment test</h2>
  <p>Amount: NPR ${amount} &middot; transaction_uuid: <code>${transactionUuid}</code></p>
  <p><a href="${checkoutUrl}" style="display:inline-block;background:#60bb46;color:#fff;border:none;padding:10px 18px;cursor:pointer;font-size:16px;text-decoration:none">Pay with eSewa (UAT)</a></p>
  <p>Test login: eSewa ID <code>9711111111</code> (or <code>9711111112</code> / <code>9711111113</code>), password <code>Nepal@123</code>, token <code>123456</code>.<br>If rejected, try password <code>1122</code> (the test MPIN).</p>
  <p>After paying, check settlement with:<br><code>npm run esewa:test -- --status ${transactionUuid} ${amount}</code></p>
  <p>Each run creates a fresh transaction. Re-running this script is safe; re-clicking an old page is not (duplicate UUID).</p>
</body>
</html>
`)

console.log(`Wrote ${out}`)
console.log('Open it in your browser and click the button (backend must be running).')
console.log(`transaction_uuid: ${transactionUuid}`)
