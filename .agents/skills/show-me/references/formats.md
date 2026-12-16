# Choose one shape

One JSON object needs `type`, `title`, `before` and `after`. The two sides use the same shape. Keep the JSON data-only. Render visuals separately. A side can be empty for additions or removals. Each side supports up to 80 entries. Text fields support 1–300 characters. Keep the whole object below 64K characters.

| Type and example                              | Each side contains                                                 |
| --------------------------------------------- | ------------------------------------------------------------------ |
| [procedure](../examples/procedure.json)       | Ordered strings such as `["check","register.claim"]`               |
| [architecture](../examples/architecture.json) | Unordered import strings such as `["app -> domain"]`               |
| [sequence](../examples/sequence.json)         | Ordered messages such as `["UI -> API: Submit"]`                   |
| [decision](../examples/decision.json)         | Case names mapped to string results such as `{"5 units":"accept"}` |
| [trace](../examples/trace.json)               | Ordered result strings for one scenario                            |
| [state](../examples/state.json)               | Transition strings such as `["Pending -> Closed"]`                 |
| [flow](../examples/flow.json)                 | Data movement strings such as `["Form -> API"]`                    |
| [schema](../examples/schema.json)             | Column names mapped to type strings                                |
| [api](../examples/api.json)                   | API names mapped to signature strings                              |
| [impact](../examples/impact.json)             | An unordered list of consumer paths                                |
| [timeline](../examples/timeline.json)         | Ordered event labels with times                                    |
| [alternatives](../examples/alternatives.json) | Criteria mapped to string values for A and B                       |

Optional fields are `why` for the consequence, `source` for one repository-relative source path, `behavior` for an existing requirement or task ID, and `test` for the exact test title linked to that behavior. Omit unknown links. Example IDs and file paths are illustrative.

Use identical labels for retained steps. Repeated labels pair by occurrence. Renaming a step appears as removal plus addition. Changing the value for an existing table key appears as a modification. Omit unknown links. If the starting state is unknown, describe the assumption in `why` or ask for it.
