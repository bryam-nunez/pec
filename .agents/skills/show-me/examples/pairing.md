# Does the limit include five?

Illustrative conversation. Deliver each part at its own checkpoint.
The test outcomes below are examples. Use actual results when pairing.

## Decide

The form says “up to five”. Only one of these orders changes if we include
the limit.

```text
Quantity       0       4       5       6
Below five     reject  accept  reject  reject
Through five   reject  accept  accept  reject
```

Keeping the rule would require changing the form to say “up to four”.
I recommend accepting five so the checkout honors the displayed offer.
Should five be valid?

Pause here. Suppose the developer agrees and asks for the change.

## Reproduce

The new test tries exactly five units. The current rule fails at the boundary.

```text
expect(accepts(5)).toBe(true)
       └── received false   ← 5 < 5 is false
```

## Fix

The lower bound already rejects zero. Only the upper bound needs to move.

```diff
 function accepts(units) {
-  return units > 0 && units < 5;
+  return units > 0 && units <= 5;
 }
```

## Review

The boundary test now passes. I also checked the adjacent cases so we can
see how far the change reaches.

```text
0 → reject     4 → accept     5 → accept ✓     6 → reject
```

This checks the rule for whole units. I haven't exercised the form itself.
