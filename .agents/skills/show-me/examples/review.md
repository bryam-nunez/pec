# Why can the new tests pass while migration still fails?

Illustrative review. The new form always supplies a department. Existing
requests were created before departments existed.

```diff
 request.id          UUID
-request.owner       required text
+request.owner       optional text
+request.department  required → department.id
```

Follow one old row through the proposed migration.

```text
Request 42  →  owner "Jo"  →  department missing  →  required field fails
```

A test that creates a new request with a valid department skips this path.
Even if it passes, the migration still needs a rule for older rows. There is
also a separate risk for callers that assume the owner always has a value.

A default department would let us migrate immediately but might assign requests
to the wrong team. I recommend filling in verified IDs first, even if it takes
an extra step. Should unresolved requests block the migration or stay unassigned
until someone reviews them?
