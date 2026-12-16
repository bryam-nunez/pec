/// <reference types="node" />

import { readFileSync, writeFileSync } from "node:fs";

function escapeText(value: unknown) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Expected nonempty text");
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

const data: unknown = JSON.parse(readFileSync(0, "utf8"));
function fields(value: unknown) {
  if (!value || typeof value !== "object") throw new Error("Expected an object");
  const record: Record<string, unknown> = { ...value };
  return record;
}

const figures: unknown[] = Array.isArray(data) ? data : [data];
if (!figures.length) throw new Error("Provide at least one explanation");

function branch(value: unknown, index: number, figure: number) {
  const { input, step, source, code, result } = fields(value);
  const id = index === 0 ? "a" : "b";
  return `<label class="branch ${id}">
    <input type="radio" name="path-${figure}" ${index === 0 ? "checked" : ""}>
    <i aria-hidden="true">${id}</i><strong>${escapeText(input)}</strong><span>${escapeText(step)}</span>
  </label>
  <section class="${id}">
    <div><small>${escapeText(source)}</small><pre>${escapeText(code)}</pre></div>
    <aside><small>Result</small><p>${escapeText(result)}</p></aside>
  </section>`;
}

function panel(value: unknown, index: number) {
  const { title, fork, cases, note } = fields(value);
  if (!Array.isArray(cases) || cases.length !== 2) throw new Error("Provide two cases");
  const number = index + 1;
  return `<figure>
<figcaption>Fig. ${number}</figcaption>
<h2>${escapeText(title)}</h2>
<div class="fork">${escapeText(fork)}</div>
<article>
<svg viewBox="0 0 480 125" aria-hidden="true">
<defs><marker id="arrow-${number}" markerWidth="10" markerHeight="8" refX="10" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L10 4 0 8Z"/></marker></defs>
<circle cx="240" cy="18" r="16"/>
<path class="left" d="M228 29L130 125" marker-end="url(#arrow-${number})"/>
<path class="right" d="M252 29L350 125" marker-end="url(#arrow-${number})"/>
</svg>
${cases.map((item, i) => branch(item, i, number)).join("")}</article>
<footer>${escapeText(note)}</footer></figure>`;
}

const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeText(fields(figures[0]).title)}</title>
<style>
*{box-sizing:border-box}
body{--paper:white;--ink:#131313;--muted:#565656;--line:#ccc;--accent:var(--ink);
  background:var(--paper);color:var(--ink);font:17px/1.5 Georgia,serif;margin:0}
body:has(#night:checked){--paper:#0e1020;--ink:#edf0ff;--muted:#a9b5d8;--line:#36385b;--accent:#bc9aff;color-scheme:dark}
main{margin:14px clamp(12px,2vw,32px);overflow-wrap:anywhere}
header{display:flex;align-items:center;justify-content:space-between;padding-bottom:10px}
small,header,footer{font:14px/1.5 system-ui;color:var(--muted)}
label{cursor:pointer}
input{vertical-align:middle;accent-color:var(--accent)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,390px),1fr));gap:12px}
.grid:has(figure:only-child){max-width:680px;margin:auto}
figure{margin:0;min-width:0;border:1px solid var(--line);padding:14px;display:flex;flex-direction:column}
figcaption{color:var(--accent);font:italic 16px Georgia,serif}
h2{text-align:center;font-size:23px;font-weight:normal;line-height:1.2;margin:0 0 12px}
.fork{text-align:center;font:15px/1.5 monospace;margin:0 0 8px}
article{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;max-width:430px;margin:0 auto}
svg{width:100%;display:block;grid-column:1/-1;fill:var(--paper);stroke:var(--ink);stroke-width:1.4}
marker path{fill:var(--ink);stroke:none}
article:has(.a :checked) .left,article:has(.b :checked) .right{stroke:var(--accent);stroke-width:2.6}
.branch{text-align:center;position:relative;grid-row:2;padding:0 6px}
.branch input{position:absolute;opacity:0}
i{display:grid;place-items:center;margin:auto auto 8px;width:34px;height:34px;border:1.4px solid;border-radius:50%}
.branch:hover i,.branch:has(:focus-visible) i{outline:1px solid;outline-offset:4px}
.branch:has(:checked) i{color:var(--paper);background:var(--accent);border-color:var(--accent)}
strong,span{display:block;font:15px/1.5 monospace}
span{color:var(--muted);font:14px/1.6 system-ui}
section{display:none;grid-column:1/-1;grid-row:3;margin-top:14px;border-top:1px solid var(--line);padding-top:10px}
.branch:has(:checked)+section{display:block}
pre,p{white-space:pre-wrap;font:14px/1.4 monospace;margin:4px 0 10px}
p{color:var(--accent)}
footer{margin-top:auto;padding-top:10px;border-top:1px solid var(--line)}
body:has(#night:checked) svg{stroke:#89bcff}
</style>
<main><header><span>Select a path in each figure</span><label><input id="night" type="checkbox" checked> Blue / violet</label></header>
<div class="grid">${figures.map(panel).join("")}</div></main></html>`;

writeFileSync(process.argv[2], html, { flag: "wx" });
