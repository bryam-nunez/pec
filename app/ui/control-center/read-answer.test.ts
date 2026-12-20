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

test("only a completed answer applies a map action and citations stay unique", async () => {
  const actions: string[] = [];
  const text = '{"map":"late"}\n{"delta":"Answer"}\n{"sources":["guide","guide"]}\n';
  const first = new Response(text).body;
  const second = new Response(text + '{"done":true}\n').body;
  if (!first || !second) throw new Error("Missing streams");
  const hooks = { map: (view: string): number => actions.push(view) };
  await expect(readAnswer(first, () => undefined, hooks)).rejects.toThrow("Incomplete");
  expect(actions).toEqual([]);
  expect(await readAnswer(second, () => undefined, hooks)).toBe(
    "Answer\n\n**References**\n- guide",
  );
  expect(actions).toEqual(["late"]);
});
