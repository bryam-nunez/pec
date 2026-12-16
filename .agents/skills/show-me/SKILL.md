---
name: show-me
description: Use for "show me", visual explanations of code or concepts, tracing an input, visual diffs, and comparisons of designs, interactions or outcomes.
---

# Show me

Answer one question visually. Leave application code, tests, tasks and staging untouched unless the user also requests changes.

## Show the answer first

- For “last changes”, batch Git status, the relevant diff and short source excerpts in one read when possible. Include new files. On a clean tree compare HEAD with its first parent (or show the initial commit as additions). Respect an explicit scope. See [baselines](references/evidence.md) for other cases.
- Give the first useful diagram as soon as the source supports it. If more work follows, put it in a progress update. Keep a complete, concise answer in the final response. Honor JSON-only requests.
- Reuse evidence from this session only when it covers the same inputs and unchanged relevant files. Label source predictions and previous runs. For a source explanation, skip fresh suites, builds and browser launches. When verification is requested or the answer depends on runtime behavior, run the smallest relevant check and report its limits.
- Read only the reference or example needed for this question. Stop once the picture, trace and consequence answer it.

## Make the behavior visible

1. Inspect the relevant source. Choose a small real example and link to it. When a concept needs a fictional example, label it as illustrative.
2. Start with a diagram or pair it with a short code excerpt. Match labels or line numbers across both. See the [worked example](examples/complexity.md).
3. Trace one input through the diagram to its result. Change one value across a boundary and show where the path diverges. For a metric, calculate it on the example and explain what the number means. Keep policy thresholds separate.
4. Finish with the practical consequence and the most important uncertainty. Separate predictions, implementation and [executed evidence](references/evidence.md).

## Choose the picture

Prefer a lean textbook diagram with small circular nodes, thin directed arrows, short labels and open space. Default to blue and violet on a dark background with a monochrome option. For multiple explanations, group them in one page of compact, lightly outlined boxes numbered in reading order. Fit as many columns as remain legible, then wrap to the next row. Keep labels short and avoid nested scrolling.

For several two-path explanations pass an array of the objects below to the renderer in one call. Each figure gets its own number and independent controls. A single object still works.

- For control flow, draw decisions with labeled branches and explicit exits. For sequences, show participants and ordered messages. For architecture, show ownership and directed dependencies. For comparisons, align matching elements and highlight changes.
- Show a readable diagram in the response. Use a rendered diagram where supported or a compact text drawing for a terminal. Add a table when it helps compare cases.
- For a simple explanation, finish inline. When switching between two paths helps, keep the interactive walkthrough. Run the prechecked [renderer](paths.ts) once with a fresh ignored or temporary output path. Supply plain text via quoted stdin. No need to read the renderer or recheck its layout for ordinary content changes.

  ```sh
  node .agents/skills/show-me/paths.ts .review/proposals/example-001.html <<'JSON'
  {"title":"Which branch runs?","fork":"x > 0","cases":[
    {"input":"x = 0","step":"False","source":"Illustrative · L1","code":"x > 0 ? 1 : 0","result":"0"},
    {"input":"x = 1","step":"True","source":"Illustrative · L1","code":"x > 0 ? 1 : 0","result":"1"}],
  "note":"Illustrative. Zero takes the false branch."}
  JSON
  ```

- Ensure the directory exists and Git ignores the output, or use a temporary directory. After successfully generating an interactive page, open it once in the user’s default desktop browser unless they request otherwise. On this desktop, open a fresh copy from Downloads with `chromium --new-tab` in the existing browser session so the browser can read it outside hidden directories. Elsewhere use the desktop opener. Always include a direct link. If the desktop is unavailable or opening fails, say so and keep the walkthrough inline. For a requested custom interaction, use self-contained offline HTML with inline SVG. Check new layouts and controls at narrow width when possible. Escape source text, never execute supplied code, and avoid external assets, analytics and new dependencies.

## Comparisons and proposals

For existing changes use the requested [baseline](references/evidence.md). Label the states with actual revisions or names. For proposals label intent and assumptions. Keep unchanged names stable and mark additions, removals and changed results.

For a reusable proposal, save one [comparison object](references/formats.md) alongside the visual. Use a lowercase, hyphenated name such as `retry-policy.json`. Read only the matching example. Never present sample IDs, paths or results as evidence. Keep separate alternatives in separate files. For JSON-only requests return just the object. A concept walkthrough needs no JSON.
