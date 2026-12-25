import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// The factory builds a brand-new MCP server for every request.
// Nothing about a request lives outside this function, so two users calling
// at the same moment can never see each other's data (book lesson 17.4).
function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });

	server.registerTool(
		"greet",
		{
			title: "Greet someone",
			description:
				"Say hello to a person by name. Use this when the user asks to greet, welcome or say hi to someone.",
			inputSchema: z.object({
				name: z
					.string()
					.trim()
					.min(1)
					.max(100)
					.describe("The name of the person to greet, e.g. Muzammil"),
			}),
			outputSchema: z.object({ greeting: z.string() }),
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		({ name }) => {
			const greeting = `Hello, ${name}! Welcome to Stockroom's MCP server.`;
			// Return a short text for the model plus the same data in structured form.
			return {
				content: [{ type: "text", text: greeting }],
				structuredContent: { greeting },
			};
		},
	);

	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Get the current date and time. Use this when the user asks what time or date it is, optionally in a specific place. Pass an IANA timezone such as Asia/Karachi or Europe/Berlin; leave it out for UTC.",
			inputSchema: z.object({
				timezone: z
					.string()
					.max(64)
					.optional()
					.describe("IANA timezone name, e.g. Asia/Karachi. Defaults to UTC."),
			}),
			outputSchema: z.object({ timezone: z.string(), iso: z.string(), local: z.string() }),
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		({ timezone }) => {
			const zone = timezone ?? "UTC";
			const now = new Date();
			let local: string;
			try {
				local = now.toLocaleString("en-GB", {
					timeZone: zone,
					dateStyle: "full",
					timeStyle: "long",
				});
			} catch {
				// A clear, recoverable error: the model can retry with a valid zone.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `"${zone}" is not a valid IANA timezone. Try a name like Asia/Karachi or Europe/London.`,
						},
					],
				};
			}
			return {
				content: [{ type: "text", text: `It is ${local} (${zone}).` }],
				structuredContent: { timezone: zone, iso: now.toISOString(), local },
			};
		},
	);

	return server;
}

// The handler is created once, when the Worker starts. It holds no request data:
// on each request it calls createServer() to get a fresh server.
const mcpHandler = createMcpHandler(createServer, { route: "/mcp" });

export default {
	fetch(request, env, ctx): Promise<Response> | Response {
		const url = new URL(request.url);
		if (url.pathname === "/mcp") {
			return mcpHandler(request, env, ctx);
		}
		return new Response("learn-mcp-step-01: the MCP endpoint is at /mcp\n", { status: 404 });
	},
} satisfies ExportedHandler;
