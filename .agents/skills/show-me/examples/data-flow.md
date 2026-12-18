# Where could an address leak?

Illustrative change. A form sends an email address and a plan name. Analytics
only needs the plan. Follow one submission through both outgoing paths.

```text
Form → API ─┬─▶ select plan ──▶ Analytics   {plan}
            └─▶ log raw body ─▶ Logs        {email, plan}  ← still exposed
```

Filtering the analytics event protects one destination. The logger still sees
the original body. Move the field selection ahead of both telemetry outputs
and pass the address only to the service that needs it.

To check the fix, submit a synthetic address and capture both outputs.
Expect the plan in each and the address in neither. Checking the plan catches
a misleading pass if the test collected no events at all.
