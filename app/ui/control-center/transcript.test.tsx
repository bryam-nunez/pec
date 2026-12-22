import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vite-plus/test";
import { Transcript } from "./transcript";
import { prepareQuestion, type Chat } from "./use-chat";

const turns = [
  { question: "Madrid?", answer: "Atocha" },
  {
    question: "Train 12345\n\nLate?",
    answer: "Yes",
    selection: { kind: "train", key: "id" } as const,
  },
  { question: "How late?", answer: "10 minutes" },
];

test("both sides offer copy and retry, only the question offers edit", () => {
  const noop = (): void => undefined;
  const chat: Chat = { turns: turns.slice(0, 1), partial: "", clear: noop, send: noop };
  const html = renderToStaticMarkup(<Transcript chat={chat} />);
  expect(html.match(/aria-label="(Retry|Edit|Copy)"/g)).toEqual(
    ["Retry", "Edit", "Copy", "Copy", "Retry"].map((label) => 'aria-label="' + label + '"'),
  );
});

test("revising a question keeps its attachment and only earlier context", () => {
  const result = prepareQuestion(turns, "Train 12345\n\nWhen?", undefined, 1);
  expect(result.before).toEqual([turns[0]]);
  expect(result.selection).toEqual(turns[1]?.selection);
  expect(result.question).toBe("Train 12345\n\nWhen?");
  expect(turns).toHaveLength(3);
});
