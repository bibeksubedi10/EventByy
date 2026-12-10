import { Router } from 'express'
import { wrapAsyncRoutes } from '../lib/asyncRoutes.js'

// eSewa UAT checkout bridge.
//
// eSewa retired the old UAT form URL and now runs the UAT API on
// https://rc.esewa.com.np, but the checkout SPA is still served from
// https://rc-epay.esewa.com.np whose own /api/epay backend 404s. The SPA
// therefore cancels every payment and bounces users to esewa.com.np.
//
// This bridge serves the SPA from our own origin and proxies its relative
// /api/epay calls to the live UAT API host, so the sandbox checkout works
// end-to-end. The backend pre-POSTs the signed form server-side and sends
// the browser here with the bookingId eSewa returned.

const SPA_ORIGIN = 'https://rc-epay.esewa.com.np'
const API_ORIGIN = 'https://rc.esewa.com.np'

const router = wrapAsyncRoutes(Router())

let spaHtmlCache = null
const assetCache = new Map()

async function loadSpaHtml() {
  if (!spaHtmlCache) {
    const res = await fetch(`${SPA_ORIGIN}/epay`, { signal: AbortSignal.timeout(15000) })
    if (!res.ok) throw new Error(`Could not load the eSewa checkout SPA (HTTP ${res.status}).`)
    spaHtmlCache = await res.text()
  }
  return spaHtmlCache
}

async function serveSpa(_req, res) {
  res.type('html').send(await loadSpaHtml())
}

async function proxyAsset(req, res) {
  const path = req.path
  let asset = assetCache.get(path)
  if (!asset) {
    const upstream = await fetch(SPA_ORIGIN + path, { signal: AbortSignal.timeout(15000) })
    if (!upstream.ok) return res.status(502).json({ success: false, message: 'eSewa checkout asset unavailable.' })
    asset = {
      type: upstream.headers.get('content-type') || 'application/octet-stream',
      body: Buffer.from(await upstream.arrayBuffer()),
    }
    assetCache.set(path, asset)
  }
  res.type(asset.type).send(asset.body)
}

// The SPA loads reCAPTCHA/CDN scripts and inline styles; helmet's default
// security headers would block them on our origin.
router.use((_req, res, next) => {
  for (const header of [
    'Content-Security-Policy',
    'Cross-Origin-Opener-Policy',
    'Cross-Origin-Embedder-Policy',
    'Cross-Origin-Resource-Policy',
  ]) res.removeHeader(header)
  next()
})

// Proxy the SPA's API calls to the live UAT host (raw body, cookies rewritten
// to our origin). Mounted before express.json so the body stream is untouched.
router.all('/api/epay/*', async (req, res) => {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const body = Buffer.concat(chunks)

  // Forward every header the SPA sends (it may use any custom auth header),
  // except hop-by-hop ones and accept-encoding (fetch handles decompression).
  const hopByHop = new Set(['host', 'connection', 'content-length', 'transfer-encoding', 'accept-encoding', 'keep-alive', 'upgrade', 'te', 'trailer', 'proxy-authenticate', 'proxy-authorization'])
  const headers = {}
  for (const [name, value] of Object.entries(req.headers)) {
    if (hopByHop.has(name) || value === undefined) continue
    headers[name] = Array.isArray(value) ? value.join(', ') : value
  }
  // Look like the official SPA to eSewa's API.
  headers.origin = SPA_ORIGIN
  headers.referer = `${SPA_ORIGIN}/`

  if (req.path === '/api/epay/login' || req.path.startsWith('/api/epay/client/')) {
    console.log(`[esewa-bridge] auth debug ${req.method} ${req.path} | user_token: ${headers.user_token ? headers.user_token.slice(0, 12) + '…' : 'MISSING'} | cookie: ${headers.cookie ? headers.cookie.slice(0, 40) + '…' : 'MISSING'}`)
  }

  const upstream = await fetch(API_ORIGIN + req.originalUrl, {
    method: req.method,
    headers,
    body: body.length ? body : undefined,
    redirect: 'manual',
    signal: AbortSignal.timeout(20000),
  })

  if (req.path === '/api/epay/login') {
    console.log('[esewa-bridge] login response headers:', JSON.stringify({
      setCookie: (upstream.headers.getSetCookie?.() || []).map((c) => c.slice(0, 120)),
      hasToken: Object.keys(await upstream.clone().json().catch(() => ({}))),
    }))
  }

  for (const cookie of upstream.headers.getSetCookie?.() || []) {
    const cleaned = cookie
      .split(';')
      .map((part) => part.trim())
      .filter((part) => !/^domain=/i.test(part) && !/^secure$/i.test(part) && !/^samesite=/i.test(part))
      .join('; ')
    res.append('Set-Cookie', cleaned)
  }

  const contentType = upstream.headers.get('content-type')
  if (contentType) res.type(contentType)
  const location = upstream.headers.get('location')
  if (location) res.setHeader('Location', location)

  const payload = Buffer.from(await upstream.arrayBuffer())
  if (upstream.status >= 400) {
    console.error(`[esewa-bridge] ${req.method} ${req.path} -> ${upstream.status}:`, payload.toString('utf8').slice(0, 300))
  } else {
    console.log(`[esewa-bridge] ${req.method} ${req.path} -> ${upstream.status}`)
  }
  res.status(upstream.status).send(payload)
})

// SPA entry point — same path eSewa's own redirect uses.
router.all('/epay', serveSpa)

// SPA routes on hard reload / deep links.
for (const path of ['/auth', '/payment-cancelled', '/epay/payment-success', '/epay/payment-failed']) {
  router.get(path, serveSpa)
}

// Static assets the SPA requests with relative paths (runtime/polyfills/main
// bundles, i18n json, images). Never touch our own /uploads or /api routes.
router.get(/^\/(runtime|polyfills|main)\.[a-f0-9]+\.js$/, proxyAsset)
router.get(/\.(js|css|json|png|jpg|jpeg|svg|ico|woff2?|ttf|eot)$/, (req, res, next) => {
  if (req.path.startsWith('/uploads') || req.path.startsWith('/api')) return next()
  return proxyAsset(req, res)
})

export default router
