# What can we claim?

Start with the behavior the developer cares about. Compare one input against
the same baseline throughout. Give source locations when they help someone
check the explanation.

## Choose a baseline

Use `git status --short --untracked-files=all` and inspect the relevant paths.
Respect a named revision or range. Keep unrelated work out of the explanation.

- Staged changes use `git diff --cached -- <path>`. Unstaged edits use
  `git diff -- <path>`. Read untracked files separately.
- For the whole working tree compare with `git diff HEAD -- <path>` if HEAD
  exists. Before the first commit, show staged and untracked files as additions.
- For “last changes” on a clean tree compare HEAD with its first parent.
  Show a root commit as additions. For branch divergence use the merge base.
- Without Git, use the supplied versions or label the missing baseline.

## Separate intention, implementation and observation

- **Proposed.** Explain the intended behavior and assumptions. Use the linked
  task or requirement when available. Label hypothetical numbers and outcomes.
- **Implemented.** Read the relevant source. Follow call order including repeats.
  For architecture, distinguish imports from runtime calls. For impact, follow
  consumers through public entry points to tests. Name the paths inspected.
- **Verified.** Report what actually ran and what it checked. Read the assertions,
  compare them with the agreed example and identify any missing cases. Keep
  static checks, simulated inputs and observed runtime behavior distinct.

For example, consider the impact of adding a facade behind a public entry point.

```text
Before  test → public index → approval
After   test → public index → facade → approval
```

The import chain shows which callers might be affected. A passing test that
only imports the index cannot establish that approval still handles retries.

Use the smallest relevant check when verification is requested or necessary.
For explanation alone, label source predictions and previous runs. Never
present example output as observed or change a test to fit a demonstration.
Report mismatches even if a suite passed. Recheck affected claims after edits.
