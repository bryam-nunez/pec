import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vite-plus/test";
import { ChatHeader } from "./chat-header";

test("a completed answer leaves chat controls in the assistant header", () => {
  const noop = (): void => undefined;
  const chat = {
    turns: [{ question: "Which trains are late?", answer: "No delays." }],
    error: false,
    partial: "",
    clear: noop,
    send: noop,
  };
  const header = renderToStaticMarkup(<ChatHeader chat={chat} close={noop} open={noop} />);
  expect(header).toContain('aria-label="Clear conversation"');
  expect(header).toContain('aria-label="Model settings"');
  expect(header).not.toMatch(/AI activity|Monitoring/i);
});
