# What has happened when the API replies?

Illustrative timing. Moving email to a queue lets a customer leave the
page sooner. The label on the confirmation screen now matters.

```text
Before   Client → API → Mail accepts message → API replies
After    Client → API → Queue accepts job    → API replies
                            └──▶ Worker → Mail may accept later
```

The worker might run before or after the reply. Here is one possible run
with a batched audit log.

```text
09:00          09:02          09:04             09:05
Job queued ──▶ Reply sent ──▶ Mail accepted ──▶ Audit batch written
```

At 09:02 we can say “Queued”. Even at 09:04 we only know the mail service
accepted the message. Inbox delivery needs separate evidence. A missing audit
row at 09:03 is consistent with the batch schedule.
