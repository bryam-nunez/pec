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
  const actions: unknown[] = [];
  const text = '{"map":"late"}\n{"delta":"Answer"}\n{"sources":["guide","guide"]}\n';
  const first = new Response(text).body;
  const second = new Response(text + '{"done":true}\n').body;
  if (!first || !second) throw new Error("Missing streams");
  const hooks = {
    map: (view: unknown): void => {
      actions.push(view);
    },
  };
  await expect(readAnswer(first, () => undefined, hooks)).rejects.toThrow("Incomplete");
  expect(actions).toEqual([]);
  expect(await readAnswer(second, () => undefined, hooks)).toBe(
    "Answer\n\n**References**\n- guide",
  );
  expect(actions).toEqual(["late"]);
});

test("map confirmations come from the applied filters, even if the model mentions a stale band", async () => {
  const body = new Response('{"map":"1_5"}\n{"delta":"All trains"}\n{"done":true}\n').body;
  if (!body) throw new Error("Missing stream");
  const updates: string[] = [];
  const answer = await readAnswer(body, (text) => updates.push(text), {
    map: (): string => "Delay · 1–5 min",
  });
  expect(updates).toEqual([]);
  expect(answer).toBe("Delay · 1–5 min");
});

test("Spanish replies keep their sources and use the selected language for references", async () => {
  const body = new Response('{"delta":"Cádiz"}\n{"sources":["Renfe"]}\n{"done":true}\n').body;
  if (!body) throw new Error("Missing stream");
  expect(await readAnswer(body, () => undefined, { language: "es" })).toBe(
    "Cádiz\n\n**Referencias**\n- Renfe",
  );
});

test("a confirmed nearby query gets its answer directly from the live map", async () => {
  const body = new Response(
    '{"map":{"place":"Barcelona","radiusKm":25,"lateOnly":true}}\n{"done":true}\n',
  ).body;
  if (!body) throw new Error("Missing stream");
  expect(await readAnswer(body, () => undefined, { map: () => "5 late trains" })).toBe(
    "5 late trains",
  );
});
