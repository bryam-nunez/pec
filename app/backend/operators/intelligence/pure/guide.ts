import { Schema } from "effect";
import guide from "../../../../../docs/railway-data.md?raw";

export const references = Schema.Array(
  Schema.Struct({ source: Schema.String, excerpt: Schema.String }),
);
const mapSection = "How PEC implements maps";
const sections = [
  mapSection,
  "Resolve scheduled stops locally",
  "Station boards",
  "Selected train path",
  "Estimated railway links",
  "How old is a provider answer?",
];
const ignored =
  "what where when does this that with from which have will they about your there their show tell".split(
    " ",
  );
function terms(text: string): Set<string> {
  const words =
    text
      .toLowerCase()
      .replace(/\bmaps?\b/g, "maps")
      .match(/[a-z]{4,}/g) ?? [];
  return new Set(words.filter((word) => !ignored.includes(word)));
}
function passages(): Array<{ source: string; excerpt: string; words: Set<string> }> {
  const items = [];
  let title = "";
  for (const line of guide.split("\n")) {
    if (line.startsWith("#")) title = line.replace(/^#+ /, "");
    else if (
      sections.includes(title) &&
      line.length > 40 &&
      !line.startsWith("Run ") &&
      !line.startsWith("```")
    ) {
      const excerpt = line.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/^- /, "");
      items.push({
        source: "docs/railway-data.md — " + title,
        excerpt,
        words: terms(title + " " + excerpt),
      });
    }
  }
  return items;
}
const index = passages();
export function searchGuide(query: string): typeof references.Type {
  const keys = [...terms(query)];
  if (
    keys.includes("maps") &&
    keys.some((key) => /^(implement|architect|render|technolog|built|work)/.test(key))
  ) {
    return index
      .filter((item) => item.source.endsWith(mapSection))
      .slice(0, 3)
      .map(({ source, excerpt }) => ({ source, excerpt }));
  }
  return index
    .map((item) => ({
      ...item,
      score:
        keys.filter((key) => item.words.has(key)).length +
        (keys.length > 1 && item.excerpt.toLowerCase().includes(keys.join(" ")) ? keys.length : 0),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ source, excerpt }) => ({ source, excerpt }));
}
