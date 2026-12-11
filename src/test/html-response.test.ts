import { describe, expect, it } from "vitest";
import { escapeHtmlNullBytes } from "../html-response";

describe("HTML NUL escaping", () => {
  it("escapes raw NULs while preserving the JavaScript route identifiers", async () => {
    const source = '"__root__\0\0"';
    const response = escapeHtmlNullBytes(new Response(source, { headers: { "content-type": "text/html; charset=utf-8" } }));
    const html = await response.text();
    expect(html).not.toContain("\0");
    expect(html).toBe('"__root__\\u0000\\u0000"');
    expect(JSON.parse(html)).toBe("__root__\0\0");
  });

  it("preserves split UTF-8 bytes and response metadata without buffering the stream", async () => {
    const bytes = new TextEncoder().encode("Mariña\0PCR");
    const stream = new ReadableStream<Uint8Array>({ start(controller) {
      for (const byte of bytes) controller.enqueue(new Uint8Array([byte]));
      controller.close();
    } });
    const response = escapeHtmlNullBytes(new Response(stream, {
      status: 404, statusText: "Not Found",
      headers: { "content-type": "text/html", "content-length": "11", etag: "old", "x-test": "kept" },
    }));
    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Not Found");
    expect(response.headers.get("x-test")).toBe("kept");
    expect(response.headers.get("content-length")).toBeNull();
    expect(response.headers.get("etag")).toBeNull();
    expect(await response.text()).toBe("Mariña\\u0000PCR");
  });

  it("leaves non-HTML and bodyless responses untouched", () => {
    for (const response of [new Response(new Uint8Array([0]), { headers: { "content-type": "video/webm" } }), new Response(null, { status: 204 })]) {
      expect(escapeHtmlNullBytes(response)).toBe(response);
    }
  });
});