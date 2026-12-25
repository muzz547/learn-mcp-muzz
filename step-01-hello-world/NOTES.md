# Step 01 notes: Hello World MCP server

**Live MCP URL:** https://learn-mcp-step-01.muzz547.workers.dev/mcp

A minimal remote MCP server on Cloudflare Workers with two tools: `greet` (takes a required `name`) and `get_time` (takes an optional IANA `timezone`, defaults to UTC). It uses no auth yet.

## How to run, test and deploy

Run every command inside `step-01-hello-world/`:

```bash
npm install          # install the pinned packages
npm run typecheck    # generate Worker types, then type-check with TypeScript 7
npm test             # Vitest in the Workers runtime (3 tests)
npx cf dev --port 8787   # local server at http://127.0.0.1:8787/mcp
npm run deploy       # cf deploy (after npx cf auth login)
```

To try it by hand, run `npx @modelcontextprotocol/inspector`, choose **Streamable HTTP** and connect to `http://127.0.0.1:8787/mcp` (`localhost` didn't connect on my Mac).

## What each file does

- `src/index.ts`: the server. `createMcpHandler` is created once; for every request it calls `createServer()`, which builds a fresh `McpServer` and registers the two tools.
- `cloudflare.config.ts`: Worker name `learn-mcp-step-01`, compatibility date 2026-12-19, Workers Logs on.
- `test/index.test.ts`: 20 concurrent `greet` calls each get exactly their own name back; an unknown timezone gives a clear error; paths other than `/mcp` answer 404.

## Why a fresh server per request

If one `McpServer` were created at module level, every request handled by the same Worker copy would share it, so concurrent calls could mix up their state and one user could get another user's reply. Building it inside the factory gives each request its own server, and nothing about a request is kept between requests.

## Evidence

- `inspector.png`: the MCP Inspector, connected locally, calling both tools
- `claude.png`: Claude calling `greet` and `get_time` on the deployed server
- `chatgpt.png`: ChatGPT calling `greet` and `get_time` on the deployed server

## Practice questions

Practice: 1 B, 2 D, 3 A, 4 C, 5 A, 6 C, 7 B, 8 D, 9 B, 10 C, 11 D, 12 C, 13 B, 14 A, 15 C
Score: 13/15. Missed 13 (answer A: only a local server can read files on a laptop) and 15 (answer D: `server/discover` and capabilities in `_meta`, no handshake).

## Reflection

- What I learned: How can I build and deploy MCP server
- What was hard and how I got past it: Understanding the deployment was hard. I got past it by discussing the errors with Claude.
- What I will learn next on my own: I will learn the next step
