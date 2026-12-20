import { expect, test } from "vite-plus/test";
import { readAnswer } from "./read-answer";

test("renders split UTF-8 text and multiline replies before the final confirmation", async () => {
  const stream = new TransformStream<Uint8Array, Uint8Array>();
  const writer = stream.writable.getWriter();
  const updates: string[] = [];
  const result = readAnswer(stream.readable, (text) => updates.push(text));
  const bytes = new TextEncoder().encode('{"delta":"Cádiz"}\n{"delta":"\\nNext"}\n');
  await writer.write(bytes.slice(0, 12));
  await writer.write(bytes.slice(12));
  await expect.poll(() => updates).toEqual(["Cádiz", "Cádiz\nNext"]);
  await writer.write(new TextEncoder().encode('{"done":true}\n'));
  expect(await result).toBe("Cádiz\nNext");
});

test.each([
  '{"delta":"partial"}\n',
  '{"done":true}\n',
  '{"delta":"x"}\n{"done":tr',
  '{"delta":123}\n',
])("rejects incomplete or invalid responses", async (text) => {
  const body = new Response(text).body;
  if (!body) throw new Error("Missing test stream");
  await expect(readAnswer(body, () => undefined)).rejects.toThrow(/reply/);
});
