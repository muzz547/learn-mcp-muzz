import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";

// Builds one MCP tools/call request the way a 2026-07-28 client sends it:
// the method and tool name travel in headers as well as in the JSON body,
// and the protocol version and client capabilities ride in _meta on every request.
function callTool(
	id: number,
	tool: string,
	args: { name: string } | { timezone: string },
): Promise<Response> {
	return exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json, text/event-stream",
			"MCP-Protocol-Version": "2026-07-28",
			"Mcp-Method": "tools/call",
			"Mcp-Name": tool,
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method: "tools/call",
			params: {
				name: tool,
				arguments: args,
				_meta: {
					"io.modelcontextprotocol/protocolVersion": "2026-07-28",
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});
}

type GreetResponse = { id: number; result: { structuredContent: { greeting: string } } };

describe("learn-mcp-step-01", () => {
	it("keeps no state between requests: 20 concurrent greets each get their own name", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `Person-${i}`);

		// Fire all 20 calls at once, so any shared state would show up as a mixed-up reply.
		const responses = await Promise.all(names.map((name, i) => callTool(i, "greet", { name })));

		for (const [i, response] of responses.entries()) {
			expect(response.status).toBe(200);
			const body = await response.json<GreetResponse>();
			expect(body.id).toBe(i);
			// An exact match proves the reply holds this name and no one else's.
			expect(body.result.structuredContent.greeting).toBe(
				`Hello, ${names[i]}! Welcome to Stockroom's MCP server.`,
			);
		}
	});

	it("get_time returns a clear error for an unknown timezone", async () => {
		const response = await callTool(1, "get_time", { timezone: "Mars/Base" });
		const body = await response.json<{ result: { isError: boolean } }>();
		expect(body.result.isError).toBe(true);
	});

	it("answers 404 outside /mcp", async () => {
		const response = await exports.default.fetch("https://example.com/");
		expect(response.status).toBe(404);
	});
});
