import { describe, expect, it } from "vitest";
import { withSecurityHeaders } from "../security-headers";

describe("security response headers", () => {
  it("allows only same-origin and the owner's IONOS frame, without restricting resources", () => {
    const response = withSecurityHeaders(new Response("SIM-PCR"));
    expect(response.headers.get("Content-Security-Policy")).toBe("frame-ancestors 'self' https://pcr.mirandafernandes.es;");
    expect(response.headers.get("X-Frame-Options")).toBeNull();
  });
  it("sets nosniff while preserving status, headers and body", async () => {
    const response = withSecurityHeaders(new Response("body", { status: 404, headers: { "Content-Type": "text/html" } }));
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.status).toBe(404);
    expect(response.headers.get("Content-Type")).toBe("text/html");
    expect(await response.text()).toBe("body");
  });
});