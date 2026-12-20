// Some OpenAI-compatible gateways send a bare [DONE] line, which SSE parsers ignore.
// Correct only that line, even when it arrives across multiple network chunks.
function completionLines(): TransformStream<string, string> {
  let pending = "";
  return new TransformStream({
    transform(chunk, controller): void {
      const lines = (pending + chunk).split("\n");
      pending = lines.pop() ?? "";
      for (const line of lines) {
        controller.enqueue(line.trim() === "[DONE]" ? "data: [DONE]\n" : line + "\n");
      }
    },
    flush(controller): void {
      if (pending.trim() === "[DONE]") controller.enqueue("data: [DONE]\n\n");
      else if (pending) controller.enqueue(pending);
    },
  });
}

export const fetchCompletion: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (!response.ok || !response.body) return response;
  const body = response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(completionLines())
    .pipeThrough(new TextEncoderStream());
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  return new Response(body, { status: response.status, headers });
};
