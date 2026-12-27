# A bad tool compared with a good one

The model never sees the code. It chooses a tool only from the name, description and input schema, so those three decide whether the right call happens.

- **Bad version:** `process` in [`src/bad-example.ts`](src/bad-example.ts). It is never registered, so it isn't part of the live server.
- **Good version:** `list_notes` and `delete_note` in [`src/index.ts`](src/index.ts).

|               | Bad: `process`                               | Good: `list_notes` and `delete_note`                               | Why it matters                                                                             |
| ------------- | -------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Name          | A word no user would say about notes         | Uses the user's own words, "list", "delete" and "notes"            | Some clients search tool names for words from the request, so `process` may never be found |
| Description   | None                                         | Says what it does, when to use it and which tool to use instead    | The model can tell similar tools apart                                                     |
| Inputs        | `action` and `data`, both optional free text | A fixed list of types, a page size from 1 to 50 and a described ID | Wrong values are refused early, with a message naming the allowed ones                     |
| Jobs          | Reading and deleting in one tool             | One job per tool                                                   | Each job can have its own safety label                                                     |
| Safety labels | None                                         | `readOnlyHint` on the read, `destructiveHint` on the delete        | The app can allow a read and ask before a delete                                           |
| Large results | Stops at 50 and doesn't say so               | Returns a page and says how to get the next one                    | The model knows when it hasn't seen everything                                             |
| Errors        | `ERR_400`, or "ok" when nothing was deleted  | "No note has the ID ... Use list_notes to find the right ID"       | The model can fix its own mistake and doesn't report a false success                       |

## An example

A sales rep says, "Remove the note about Karachi Foods."

With `process`, the model has to guess that `action` should be `del`, a value written nowhere it can see. If it sends the customer's name as `data`, nothing is deleted and the tool still answers "ok".

With the good tools, `delete_note` says it needs an ID and points to `list_notes`. The model looks up the ID, the app can ask the rep to confirm, and the result names the note that was deleted.
