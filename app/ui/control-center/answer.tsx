import { memo, type JSX } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import "./answer.css";

const components: Components = {
  // Keep the transcript display-only. Model output must never load remote media.
  img: ({ alt }) => <span>{alt || "Image"}</span>,
  a: ({ children, href }) => (
    <span>
      {children}
      {href && href !== children ? " (" + href + ")" : ""}
    </span>
  ),
  pre: ({ node, children }) => {
    const code = node?.children[0];
    const classes = code?.type === "element" ? code.properties.className : undefined;
    const language = Array.isArray(classes)
      ? String(classes[0] ?? "").replace(/^language-/, "")
      : "";
    return (
      <div className="source-block">
        <div className="source-label">{language || "Code"}</div>
        <pre>{children}</pre>
      </div>
    );
  },
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
};

export const Answer = memo(function Answer({
  text,
  streaming = false,
}: {
  text: string;
  streaming?: boolean;
}): JSX.Element {
  return (
    <div className="chat-answer">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </Markdown>
      {streaming && (
        <span aria-hidden="true" className="motion-safe:animate-pulse">
          ▍
        </span>
      )}
    </div>
  );
});
