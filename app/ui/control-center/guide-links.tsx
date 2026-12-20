import { guideSections, guideSource } from "@/app/interfaces/guide-sources";
import type { JSX } from "react";
const root = "https://github.com/bryam-nunez/pec/blob/main/";
function link(path: string, label: string): JSX.Element {
  return (
    <a
      key={path}
      href={root + path}
      className="underline underline-offset-2"
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}
    </a>
  );
}

// Only registered titles can create links. Never follow a URL supplied by the model.
export function guideLinks(source: string): JSX.Element | null {
  const section = guideSections.find(({ title }) => guideSource(title) === source);
  if (!section) return null;
  const anchor = section.title.toLowerCase().replace(/\?/g, "").replaceAll(" ", "-");
  return (
    <>
      {link("docs/railway-data.md#" + anchor, section.title)}
      <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
        {section.files.map((file) => link(file, file.split("/").at(-1) ?? file))}
      </div>
    </>
  );
}
