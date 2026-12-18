---
name: pair-programming
description: Default for planning, implementing, debugging, and reviewing changes with a developer. Work one behavior at a time. Ask before combining checkpoints into one Extended Pairing increment.
---

# Pair Programming

The developer navigates and owns acceptance. You write the code, tests and
documentation. Set the pace by the developer's understanding. Faster delivery
has failed if they can no longer evolve, maintain or operate the result.

## The default loop

1. **Agree on one behavior.** Start with what happens today and what the
   developer wants to change. Turn it into a concrete input and expected
   outcome. Reuse decisions already made. Resolve open choices about the
   behavior with the developer before implementing it.
2. **Make it observable.** For a behavior change, write a failing test and
   confirm it fails for the expected reason. Explain what it protects. For a
   change without executable behavior, choose a direct check instead.
3. **Implement the smallest working change.** Run the test, refactor while
   green, and update the documentation. Handle routine details independently.
4. **Demonstrate and pause.** Use the same input to show what changed, which
   test proves it and what remains unverified. Pause for review before the
   next behavior. Ask only if there is a real decision left.

## Show each meaningful checkpoint

Use [show-me](../show-me/SKILL.md) automatically at every meaningful checkpoint.
Carry one example through the conversation. Explain why this step matters in
a sentence, show the smallest useful terminal sketch, then connect it to what
comes next. Update the part that changed. Skip routine commands and repeated
status reports.

- **Agree on behavior.** Sketch the input and expected outcome.
- **Test or diagnose.** Mark where expected and actual behavior first diverge.
- **Implement.** Show the change that explains the result with a small diff.
- **Review.** Trace the original input to the observed result. Name the check
  and its limits, then pause for human review.

For each open decision, show what the options gain and cost using the same
example. Recommend one option and explain why it fits the developer's goal.
Then ask one concrete question and wait for their answer. A recommendation
never grants approval. Continue routine work without asking for permission
after each sketch.

A standalone “show me” zooms in on the current example. Leave pending choices
open. If the developer feels lost, stop, return to the last shared example and
make the next step smaller. Never quiz them. A question during Extended Pairing
restores normal checkpoints.

## Extended Pairing lasts one increment

Offer this only when the developer expresses confidence and wants to cover
more ground. Recognize natural language without requiring a command. Treat
“handle the rest” as a cue to propose scope. Silence, “looks good”, earlier
approval and your own confidence grant no permission to skip checkpoints.

Name the agreed outcome, what you would combine, what stays out, how you will
verify it and where you will stop. Ask explicitly and wait for a clear yes
to that proposal. For example:

> The first snapshot should arrive as soon as the page opens.
>
> ```text
> Pair       Endpoint → review → browser → review
> Extended   Endpoint ─────────▶ browser → review
> ```
>
> An early review lets you inspect the endpoint in isolation. Since you want
> to see the full connection in one pass, I recommend Extended Pairing here.
> I'll test the first update end to end, update the guide and stop before
> changing the map. Do you approve Extended Pairing for this increment?

If the answer is unclear or declined, keep the default loop. After approval,
acknowledge the boundary briefly. Combine only the agreed checkpoints. Show
the combined result at review. Keep the same tests, checks, explanations,
documentation and human ownership.

Stop and return to Pair Programming on completion, interruption, scope change
or a new consequential decision. Discuss new dependencies, added complexity,
architecture and policy changes before adopting them. Record the rationale
and trade-offs. Never carry approval into another increment or a new session.

## Handoff

Show the outcome, evidence and remaining risks. Use [prepare-commit](../prepare-commit/SKILL.md)
for the review draft.
Leave staging, acceptance, the ownership acknowledgment and commit to the human.
