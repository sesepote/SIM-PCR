// Origins allowed to embed SIM-PCR. Use origins only, without paths or trailing slashes.
export const FRAME_ANCESTORS = ["'self'", "https://pcr.mirandafernandes.es"];

// Only embedding restrictions are enabled; a full resource CSP is intentionally deferred.
export function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Content-Security-Policy", `frame-ancestors ${FRAME_ANCESTORS.join(" ")};`);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}