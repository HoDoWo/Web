import { NextRequest, NextResponse } from "next/server";

/**
 * Content Security Policy with a fresh nonce for every page (OWASP A03 Injection, A05; ZAP scan #277).
 * - Scripts: only the ones Next.js renders with this request's nonce ('strict-dynamic' lets them load
 *   their own chunks). An injected <script> or inline handler has no nonce and does not run.
 * - Styles: the site's CSS files and <style> elements with the nonce. React writes style="" attributes,
 *   which a nonce cannot cover, so only attributes (style-src-attr) keep 'unsafe-inline'; an attribute
 *   cannot load or run anything.
 * - Images and videos: this site, data:/blob: previews of uploads, the backend (catalogue and listing
 *   photos) and the Google hosts of the stored product photos. No other host.
 * - The browser only talks to this site: every call to the backend goes through /api/sellers.
 * - frame-ancestors 'none': no page can be framed (clickjacking on the seller login).
 * The other security headers are set for every path in next.config.ts.
 */
const IMAGE_HOSTS = [
  // The catalogue seed links its photos to the production backend, whatever HODOWO_BACKEND_URL is.
  "https://backend-howdowo.vercel.app",
  "https://lh3.googleusercontent.com",
  "https://firebasestorage.googleapis.com",
  "https://storage.googleapis.com",
];

/** Origin of the backend the pages link images to, from HODOWO_BACKEND_URL. */
function backendOrigin(): string {
  try {
    return new URL(process.env.HODOWO_BACKEND_URL || "http://localhost:8000").origin;
  } catch {
    return "";
  }
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV !== "production";
  const backend = backendOrigin();
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    `img-src 'self' data: blob: ${backend} ${IMAGE_HOSTS.join(" ")}`.trim(),
    `media-src 'self' data: blob: ${backend}`.trim(),
    "font-src 'self' https://fonts.gstatic.com",
    `connect-src 'self'${isDev ? " ws: http://localhost:*" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: API routes answer JSON and static files run no inline script.
      source: "/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
