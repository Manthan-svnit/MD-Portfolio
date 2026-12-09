import { NextResponse, type NextRequest } from "next/server";

const PROBE_PREFIXES = [
  "/.git",
  "/.env",
  "/wp-admin",
  "/wp-login",
  "/xmlrpc.php",
  "/phpmyadmin",
] as const;

function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function buildCsp(
  nonce: string,
  isDev: boolean,
  isProd: boolean,
  upgradeInsecure: boolean,
): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' https://challenges.cloudflare.com${isDev ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
    "frame-src https://challenges.cloudflare.com",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isProd && upgradeInsecure ? ["upgrade-insecure-requests"] : []),
  ];

  return directives.join("; ");
}

function isBlockedProbePath(request: NextRequest): boolean {
  const lowerPath = request.nextUrl.pathname.toLowerCase();
  if (lowerPath === "/.well-known/security.txt") {
    return false;
  }

  for (const prefix of PROBE_PREFIXES) {
    if (
      lowerPath === prefix ||
      lowerPath.startsWith(prefix + "/") ||
      lowerPath.startsWith(prefix)
    ) {
      return true;
    }
  }

  const lowerRawUrl = request.url.toLowerCase();
  if (
    (lowerPath.startsWith("/.well-known/") || lowerRawUrl.includes("/.well-known/")) &&
    (lowerPath.includes("..") || lowerRawUrl.includes("..") || lowerRawUrl.includes("%2e%2e"))
  ) {
    return true;
  }

  return false;
}

/**
 * Next.js 16 proxy generating a fresh per-request CSP nonce, forwarding it to SSR,
 * setting CSP response headers, and blocking obvious probe paths/methods.
 */
export function proxy(request: NextRequest) {
  if (isBlockedProbePath(request)) {
    return new NextResponse(null, { status: 404 });
  }

  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD" && !request.headers.has("next-action")) {
    return new NextResponse(null, {
      status: 405,
      headers: { Allow: "GET, HEAD" },
    });
  }

  const nonce = generateNonce();
  const isDev = process.env.NODE_ENV === "development";
  const isProd = process.env.NODE_ENV === "production";
  const hostname = request.nextUrl.hostname;
  const proto =
    request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  const isLocalHttp = proto === "http" && (hostname === "localhost" || hostname === "127.0.0.1");
  const cspValue = buildCsp(nonce, isDev, isProd, !isLocalHttp);
  const reportOnly = process.env.CSP_REPORT_ONLY === "true";

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspValue);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  if (reportOnly) {
    response.headers.set("Content-Security-Policy-Report-Only", cspValue);
  } else {
    response.headers.set("Content-Security-Policy", cspValue);
  }

  return response;
}

export const config = {
  matcher: [
    {
      source:
        "/((?!api(?:/|$)|_next/static/|_next/image/|favicon\\.ico$|robots\\.txt$|sitemap\\.xml$|(?:opengraph-image|twitter-image|icon|apple-icon)(?:/|$)|.*\\.(?:png|jpe?g|webp|gif|svg|ico|woff2?|ttf|otf|pdf|css|js|map|txt|xml|webmanifest)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
