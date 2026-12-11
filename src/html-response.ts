/** Escape SSR's raw NUL bytes without buffering or decoding the HTML stream. */
export function escapeHtmlNullBytes(response: Response): Response {
  if (!response.body || !response.headers.get("content-type")?.toLowerCase().startsWith("text/html")) {
    return response;
  }

  const escape = new TextEncoder().encode("\\u0000");
  const body = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      let count = 0;
      for (const byte of chunk) if (byte === 0) count++;
      if (count === 0) {
        controller.enqueue(chunk);
        return;
      }
      const output = new Uint8Array(chunk.length + count * (escape.length - 1));
      let offset = 0;
      for (const byte of chunk) {
        if (byte === 0) {
          output.set(escape, offset);
          offset += escape.length;
        } else {
          output[offset++] = byte;
        }
      }
      controller.enqueue(output);
    },
  }));
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("etag");
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}