# Who should choose where approvals are stored?

Illustrative proposal. We want to run the same approval rule with in-memory
storage in tests and a database in production. Read each arrow as “imports”.

```text
Proposed shortcut                   Storage chosen at startup

approve ──▶ limit                   startup ──▶ approve ──▶ limit
   └──────▶ memory                     └──────▶ memory
```

The shortcut saves a setup step. It also makes every caller of approval
depend on the memory implementation. On the right, startup passes the
chosen storage object, called a register, into approval.

So how can approval still write to memory? Follow a call instead of an import.

```text
approve(request, register)
  withinLimit(request.quantity)
  register.claim(request.id)    ← startup supplied the implementation
```

I recommend choosing storage at startup because we already have two consumers
with different needs. Should both callers share the same approval function?
