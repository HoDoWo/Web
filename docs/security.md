# Security – web (OWASP review, Sprint 3)

Code review of the public home and the sellers portal (Next.js 16), 2026-12-14. Scans run only
against a local build or a preview deployment, never production or third-party hosts.

## Fixed

| OWASP Top 10 | Finding | Fix |
|---|---|---|
| A05 Misconfiguration | No security headers: the seller login could be framed (clickjacking) and no CSP | `next.config.ts`: CSP, HSTS, `X-Frame-Options: DENY` + `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP; `X-Powered-By` removed |
| A01 Access control | The `/api/sellers/[...path]` proxy joined the path as it came: `..` or an encoded `/` could reach other backend routes | Segments `.`, `..` and ones with `/` or `\` answer 404; the others are URL-encoded |
| A09 Logging / info leak | A 503 answer told the backend address and the network error | Generic message to the browser, details in the server log |

The CSP allows scripts and styles only from the site (Next.js needs `'unsafe-inline'`; `'unsafe-eval'`
only in `next dev`), images and videos from the site, `data:`/`blob:` upload previews and `https:`,
fonts from `fonts.gstatic.com`, and network calls only to the site itself (every backend call goes
through `/api/sellers`). Checked in Chromium on `/`, `/sellers`, `/seller`, `/seller/dashboard` and
`/seller/add-product`: no CSP violations.

## Checked, no change needed

- No `dangerouslySetInnerHTML`, `innerHTML` or `eval`: React escapes listings, names and messages (A03).
- No secrets in the browser bundle: no `NEXT_PUBLIC_` variables; `HODOWO_BACKEND_URL` is server-only.
- `tracking_url` links open with `rel="noreferrer"`; React 19 blocks `javascript:` URLs.
- Backend CORS is limited to `ALLOWED_ORIGINS`; the backend already sends `nosniff` and `DENY`.

## Residual risks

- **Seller token in `localStorage`** (`hodowo_seller_session`): any XSS could read it. The CSP and
  React's escaping make XSS unlikely, but the safer design is an `HttpOnly; Secure; SameSite=Strict`
  cookie set by the Next.js proxy, which then adds the `Authorization` header itself.
- **`'unsafe-inline'` scripts**: needed by Next.js without nonces; a nonce-based CSP through
  middleware would remove it.
- **No attempt limit on the seller login** (A07, backend `POST /api/sellers/login`): passwords can be
  tried without limit. The registration codes are already limited (5 attempts); the login needs the
  same, e.g. 5 wrong passwords per email and per IP in 15 minutes → 429.
