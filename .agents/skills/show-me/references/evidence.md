# Compare intent to evidence

## Choose a baseline

For Git repositories run `git status --short --untracked-files=all` and inspect the relevant paths. Keep unrelated work out of the comparison.

- For staged changes use `git diff --cached -- <path>`. For unstaged changes use `git diff -- <path>`.
- For the whole working tree check `git rev-parse --verify HEAD` first. With a commit, use `git diff HEAD -- <path>`. For a requested revision substitute that revision. For branch divergence use the merge base with the target branch.
- Before the first commit, staged files are additions. Read relevant untracked files directly because Git diffs omit them. Show new files as additions. If the previous behavior is unknown, say so.

Keep one baseline throughout. Without Git, use the supplied versions or describe the current state and label the missing baseline. For architecture questions, check any available map against current source. For intent, read the linked requirement or task when available.

## Separate three claims

- **Proposed** describes what someone wants. Both JSON sides can be hypothetical.
- **Implemented** describes what the code shows. Cite paths. For procedures compare call names and order, including repeated calls. File order alone cannot establish runtime order. For architecture compare direct imports. For impact trace downstream consumers including tests and state which paths you checked.
- **Verified** describes executed evidence. Use the repository's documented test command. Check which tests ran, read their assertions and identify the exercised cases. Report static checks separately. Label missing, skipped or ambiguous evidence as unknown.

For a decision or trace compare each predicted outcome with a real observation or an assertion that ran. Report mismatches even if the suite passed. Recheck after edits. Never copy a prediction into test output or change an assertion to make a demonstration pass.
