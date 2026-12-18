# Should a restart erase duplicate protection?

Illustrative choice. A worker accepts request 42, then restarts before the
client receives a reply. The client sends 42 again.

```text
                    After restart       Operating cost
In-memory set       accepts 42 again    process memory only
Durable register    detects duplicate   migrations, backups, recovery
```

The second row assumes a committed claim and a unique key on the request ID.
It still leaves a question about a crash between recording the claim and
performing the work.

For a disposable demo, I recommend the in-memory set because a reset is cheap.
Would processing 42 twice after a restart be acceptable here?
