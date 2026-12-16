---
name: show-me
description: Use for "show me", visual explanations of code or concepts, tracing an input, visual diffs, and comparisons of designs, interactions or outcomes.
---

# Show me

Answer one question visually. Leave application code, tests, tasks and staging untouched unless the user also requests changes.

## Make the behavior visible

1. Inspect the relevant source. Choose a small real example and link to it. When a concept needs a fictional example, label it as illustrative.
2. Start with a diagram or pair it with a short code excerpt. Match labels or line numbers across both. See the [worked example](examples/complexity.md).
3. Trace one input through the diagram to its result. Change one value across a boundary and show where the path diverges. For a metric, calculate it on the example and explain what the number means. Keep policy thresholds separate.
4. Finish with the practical consequence and the most important uncertainty. Separate predictions, implementation and [executed evidence](references/evidence.md).

## Choose the picture

- For control flow, draw decisions with labeled branches and explicit exits. For sequences, show participants and ordered messages. For architecture, show ownership and directed dependencies. For comparisons, align matching elements and highlight changes.
- Show a readable diagram in the response. Use a rendered diagram where supported or a compact text drawing for a terminal. Add a table when it helps compare cases.
- When interaction helps, also create a self-contained offline HTML page with inline SVG. Let the reader change an input and see the active route, matching lines and result together. Check the controls and a narrow viewport when possible. Avoid external assets, analytics and new dependencies. Escape source text and never execute supplied code.
- Save generated files in a local, ignored review directory or a temporary directory, using fresh filenames. Link the visual directly. If files are unavailable or unwanted, keep the full walkthrough inline.

## Comparisons and proposals

For existing changes use the requested [baseline](references/evidence.md). Label the states with actual revisions or names. For proposals label intent and assumptions. Keep unchanged names stable and mark additions, removals and changed results.

For a reusable proposal, save one [comparison object](references/formats.md) alongside the visual. Use a lowercase, hyphenated name such as `retry-policy.json`. Read only the matching example. Never present sample IDs, paths or results as evidence. Keep separate alternatives in separate files. For JSON-only requests return just the object. A concept walkthrough needs no JSON.
