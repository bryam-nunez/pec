# Why did correcting the quantity fail?

Illustrative bug. The limit is five units. A customer submits six, corrects
the number to five, then tries four. All three attempts use ID 42.

```text
Attempt          Validate first       Claim ID first
6 units          rejected             rejected
5 units          approved             duplicate  ← first visible difference
4 units          duplicate            duplicate
```

The two versions already disagree after the first attempt. To see why, look
at the order of the calls in the proposed change.

```diff
 approve(request)
-  reject if outsideLimit(request.quantity)
   return duplicate unless register.claim(request.id)
+  reject if outsideLimit(request.quantity)
   return approved
```

Claiming 42 records it as used. The rejection now leaves that record behind,
so the valid retry never gets a chance.

A test that only checks the first rejection would pass both versions.
Reuse ID 42 and assert all three outcomes in order. The middle assertion
catches the bug and the last checks that a successful claim still sticks.
