# What does “pending” let us tell the customer?

Illustrative API change. Approval used to finish during submission. A reviewer
can now decide later, so the first reply can leave the outcome open.

```diff
-approve()   → approved | duplicate | rejected
+approve()   → approved | duplicate | rejected | pending
+status(id)  → pending | approved | rejected
```

A duplicate describes a repeated submission. To see where the original
request stands, follow its ID.

```text
Request 42     New ──▶ Pending ──┬──▶ Approved
                                 └──▶ Rejected
UI message             In review      Show the final decision
```

A screen that treats every successful HTTP response as approval would
celebrate too soon. Test a pending response followed by rejection and check
that the screen never shows “Approved” along the way.
