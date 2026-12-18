# Which component should own the selection?

Illustrative layout. A user selects item 42, closes its details, then opens
them again. The highlight is our clue to where the selection belongs.

```text
Open                         Closed
┌──────────────┬──────────┐   ┌─────────────────────────┐
│ List         │ Details  │   │ List          [Details] │
│ > Item 42    │ Item 42  │   │ > Item 42               │
└──────────────┴──────────┘   └─────────────────────────┘
```

Closing the panel unmounts it. Local state would disappear with it.
The list stays visible, so the selection still has a job to do.

```text
<Workspace>                owns selectedId and panelOpen
  <List>                   reads selectedId, sends onSelect
  <Details>                reads selectedId while panelOpen
```

Keeping state in the panel is simpler if closing should reset it. I recommend
the workspace here so the highlight and details agree. Should reopening show
item 42 or start with no selection?
