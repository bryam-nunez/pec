import { useLanguage } from "../language";
import { TrainText, TrainLinks, ResultList } from "./train-links";
import { guideLinks } from "./guide-links";
import { memo, type JSX, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import "./answer.css";

export { TrainLinks, ResultList };
type Inline = "p" | "strong" | "em" | "td" | "th" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "del";
function withTrains(Tag: Inline): (props: { children?: ReactNode }) => JSX.Element {
  return function Text({ children }): JSX.Element {
    return (
      <Tag>
        <TrainText>{children}</TrainText>
      </Tag>
    );
  };
}
function Fallback({ image = false }: { image?: boolean }): JSX.Element {
  const { t } = useLanguage();
  return <>{image ? t("Image", "Imagen") : t("Code", "Código")}</>;
}
const components: Components = {
  p: withTrains("p"),
  strong: withTrains("strong"),
  em: withTrains("em"),
  td: withTrains("td"),
  th: withTrains("th"),
  h1: withTrains("h1"),
  h2: withTrains("h2"),
  h3: withTrains("h3"),
  h4: withTrains("h4"),
  h5: withTrains("h5"),
  h6: withTrains("h6"),
  del: withTrains("del"),
  li: ({ children }) => {
    const references = typeof children === "string" ? guideLinks(children) : null;
    return <li>{references ?? <TrainText>{children}</TrainText>}</li>;
  },
  // Model links and remote media stay inert.
  img: ({ alt }) => <span>{alt || <Fallback image />}</span>,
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
        <div className="source-label">{language || <Fallback />}</div>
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
