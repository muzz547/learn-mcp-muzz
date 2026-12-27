# Step 02 notes: Designing Good Tools

Live server: https://learn-mcp-step-02.muzz547.workers.dev/mcp
Route: FDE Hackathon
Hours: in class 0 · at home 2 · total 2

## What I built and how to run it

I built 4 more tools: create, list, get and delete notes. The notes are kept in Workers KV.

Run every command inside `step-02-tool-design/`:

```bash
npm install          # install the pinned packages
npm run typecheck    # generate Worker types, then type-check
npm test             # 10 tests in the Workers runtime
npx cf dev --port 8787   # local server at http://127.0.0.1:8787/mcp
npm run deploy       # cf deploy
```

## My decisions

I decided that the list tool returns every note as a short summary, because full text can fill the memory space of Claude and the server can get slower.

## Tool selection test

I began prompts 1 to 5 with "use learn-mcp-step-02", so they tested which tool the model picks inside the server. In prompt 6 I didn't name the server, and Claude found it. Claude also read its own memory about Karachi Foods, which may have helped.

| Prompt | Expected tool | Claude | ChatGPT |
| --- | --- | --- | --- |
| 1. Write down the call with Ali | `create_note` | `create_note` | Note saved |
| 2. Log the meeting with Sana | `create_note` | `create_note` | Note saved |
| 3. What have I written down? | `list_notes` | `list_notes`, then `get_note` for each note | Found all 4 notes |
| 4. What exactly did Ali ask for? | `get_note` | `list_notes`, then `get_note` | Read the saved note |
| 5. Remove the Lahore Traders note | `delete_note` | `list_notes`; nothing left to delete | Found 2 notes, asked which, then deleted both |
| 6. Delete the newer duplicate note about Karachi Foods | `delete_note` | `list_notes`, `get_note` for both, asked me first, then `delete_note` | Not tried |

ChatGPT's screens don't show tool names, so its column says what happened instead. Claude had nothing to delete in prompt 5 because ChatGPT had already removed both notes from the shared store.

Screenshots: `claude.png` (prompt 3), `chatgpt.png` (prompt 5), and `claude-prompt-N.png` and `chatgpt-prompt-N.png` for the others.

## Practice

Practice: 1 D, 2 B, 3 C, 4 D, 5 A, 6 D, 7 D, 8 B, 9 C, 10 D, 11 A, 12 C, 13 D, 14 C, 15 B
Score: 11/15. Missed 1 (answer B), 2 (answer A), 6 (answer B) and 8 (answer A).

## Reflection

- What I learned: The core concepts of building tools and how we can store data.
- What was hard, and how I got past it: The hard part was building the logic behind the tools. I got past it by reading the chapters and practicing.
- What I will learn next on my own: I will learn to build more tools.
