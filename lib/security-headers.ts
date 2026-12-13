export interface HeaderPair {
  key: string;
  value: string;
}

// Next.js emits inline scripts and styles, so 'unsafe-inline' is needed without a per-request
// nonce; everything else stays locked to our own origin. Development is left without a CSP
// because hot reload needs eval.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

export function securityHeaders(isProduction: boolean): HeaderPair[] {
  const headers: HeaderPair[] = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "Strict-Transport-Security", value: "max-age=31536000" },
  ];
  if (isProduction) headers.push({ key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY });
  return headers;
}
