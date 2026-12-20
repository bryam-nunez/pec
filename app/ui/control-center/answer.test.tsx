import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vite-plus/test";
import { Answer } from "./answer";

test.each([true, false])("formats a delay list and table with streaming=%s", (streaming) => {
  const text =
    "There are **297** late trains.\n\n1. **71852** (C2)\n2. **05668** (Avlo)\n\n| Train | Delay |\n|---|---|\n| 71852 | 166 min |";
  const markup = renderToStaticMarkup(<Answer text={text} streaming={streaming} />);
  expect(markup).toContain("<strong>297</strong>");
  expect(markup).toContain("<ol>");
  expect(markup).toContain("<li><strong>71852</strong>");
  expect(markup).toContain("<td>166 min</td>");
});

test("displays code, inline HTML and untrusted links without live elements", () => {
  const text = [
    "Use `trainCode` and <b>markup</b>.",
    "",
    "```html",
    "<script>alert(1)</script>",
    "```",
    "",
    '<img src="https://invalid.invalid/pixel" onerror="alert(1)">',
    "",
    "![remote](https://invalid.invalid/pixel)",
    "[link](javascript:alert(1))",
  ].join("\n");
  const markup = renderToStaticMarkup(<Answer text={text} />);
  expect(markup).toContain("<code>trainCode</code>");
  expect(markup).toContain("&lt;b&gt;markup&lt;/b&gt;");
  expect(markup).toContain("&lt;script&gt;");
  expect(markup).toContain("&lt;img");
  expect(markup).not.toMatch(/<(script|img|a|iframe|b)\b/);
});

test("an incomplete fence stays inert while streaming", () => {
  const markup = renderToStaticMarkup(
    <Answer streaming text={'```html\n<iframe src="https://invalid.invalid">'} />,
  );
  expect(markup).toContain("&lt;iframe");
  expect(markup).not.toContain("<iframe");
});
