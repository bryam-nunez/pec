# Why does this function score three?

Illustrative example. A storage indicator receives the number of free slots, either a nonnegative integer or a missing value.

```text
             Free slots
                 │
L2          Missing? ─── yes ──→ Unknown
                 │ no
L3          Zero? ────── yes ──→ Full
                 │ no
L4               ▼
             Available
```

```
function status(free) {
  if (free === null) return "Unknown";
  if (free === 0) return "Full";
  return "Available";
}
```

Try `0`. Line 2 says no, line 3 says yes, and the result is **Full**. Change the input to `null` and line 2 returns **Unknown** immediately. With `7`, both answers are no and line 4 returns **Available**.

For these simple branches, cyclomatic complexity is **1 starting path + 2 decisions = 3**. Each input takes one path. All three inputs exercise different paths here. The score counts independent paths. It cannot tell you whether the tests check the right results.
