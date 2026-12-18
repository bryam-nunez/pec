---
name: show-me
description: Use automatically at every meaningful pairing checkpoint and on explicit visual requests. Explain the current topic inline with concise terminal diagrams, code sketches, and diffs.
---

# Show me

Keep the explanation in the terminal. Never open a browser, start a server,
generate files or require a renderer for a visual. A request to explain
authorizes no edits.

## Tell one short story

1. Start with the question at hand. During pairing, carry the same concrete
   input from intent to review. A bare “show me” means the current step.
2. Give the reader a reason to look, then draw the smallest useful sketch.
   Use actual names, units and values. Clearly label hypothetical examples.
3. Explain what the sketch reveals and why it matters. At the next checkpoint,
   show just what changed. If another view helps, connect it with a sentence.

For an open decision, compare real alternatives on the same input. Show the
trade-off, recommend one with a reason, ask one question and wait. Leave
settled decisions alone. For a standalone explanation, stop at the answer.

## Choose a view

Use pseudocode for logic, an indented call tree for execution, a shallow tree
for files or components, and labeled arrows for interactions. Use a diff when
the change is the point. Show the whole block when context or copying matters.
Aim for 80 columns. Use a grid only when each view fits without wrapping.

## Worked examples

For a simple sketch, answer directly. For a worked example, read only the
closest match below. Borrow the teaching method and use the developer's
actual example. Never present a sample value or test as project evidence.

- [How do we carry one decision through a test and review?](examples/pairing.md)
- [Why does a corrected retry fail?](examples/debugging.md)
- [How is complexity counted?](examples/complexity.md)
- [Who owns a dependency?](examples/architecture.md)
- [Which storage option fits the requirement?](examples/decisions.md)
- [Where can sensitive data escape?](examples/data-flow.md)
- [What can the UI promise about a pending request?](examples/state.md)
- [What has happened by the time the API replies?](examples/timing.md)
- [Which component should own a selection?](examples/ui.md)
- [What could a passing test miss in a migration?](examples/review.md)

For “last changes”, inspect staged, unstaged and untracked files. On a clean
tree, show the latest commit. Respect a requested scope. Use the
[evidence guide](references/evidence.md) for baselines and verification.
Distinguish proposals, source predictions and observed results.
