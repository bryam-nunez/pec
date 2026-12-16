---
name: prepare-commit
description: Use automatically before handing completed changes to a human for review, even when nothing is staged and nobody asked for a commit. Also use when explicitly asked to prepare or refresh a commit draft.
---

# Prepare the review draft

1. Before reporting that work is ready, inspect `git status --short`, both staged and unstaged diffs, and new files from the task. Draft for the completed change under review. Exclude unrelated work. For an explicit staged-only request, use only `git diff --cached`.
2. From the repository root, resolve `template=$(git config --path --get commit.template)`. Use that path for both writing and validation. Confirm it is a dedicated local draft for this checkout, such as `.git/.gitmessage`. Preserve human edits and drafts for other pending changes. If the setting is missing, shared or unsafe, show the proposal in chat and explain why.
3. Write to `"$template"` with a Conventional Commit subject and a short explanation of why the change matters. End with a blank line and the following acknowledgment. Use the author name from `git var GIT_AUTHOR_IDENT`.

```text
- I, <name>, take ownership of this change.
```

4. Run `pre-commit run commitlint --hook-stage commit-msg --commit-msg-filename "$template"`. Fix message errors and report any validation failure.
5. Tell the human the draft is ready for LazyGit `C`. Flag differences between the draft and staged files. Refresh the draft after review changes. Leave staging, changing `-` to `x` and committing to the human.
