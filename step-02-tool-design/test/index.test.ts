import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vite-plus/test";

type ToolArgs = Record<string, string | number | null>;
type RpcParams = { name?: string; arguments?: ToolArgs };

// Sends one MCP request the way a 2026-07-28 client does: the method and tool name travel
// in headers as well as in the body, and _meta carries the protocol version every time.
async function rpc<T>(method: string, params: RpcParams): Promise<T> {
	const headers: Record<string, string> = {
		"Content-Type": "application/json",
		Accept: "application/json, text/event-stream",
		"MCP-Protocol-Version": "2026-07-28",
		"Mcp-Method": method,
	};
	if (params.name) {
		headers["Mcp-Name"] = params.name;
	}
	const response = await exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers,
		body: JSON.stringify({
			jsonrpc: "2.0",
			id: 1,
			method,
			params: {
				...params,
				_meta: {
					"io.modelcontextprotocol/protocolVersion": "2026-07-28",
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});
	const body = await response.json<{ result: T }>();
	return body.result;
}

type Note = { id: string; title: string; type: string; createdAt: string; text?: string };
type ToolResult<T> = {
	isError?: boolean;
	content: Array<{ type: string; text: string }>;
	structuredContent: T;
};
type ListResult = { notes: Array<Note>; nextCursor: string | null };

function callTool<T>(name: string, args: ToolArgs): Promise<ToolResult<T>> {
	return rpc("tools/call", { name, arguments: args });
}

async function addNote(title: string, type = "call"): Promise<Note> {
	const result = await callTool<{ note: Note }>("create_note", {
		title,
		text: `Full text of ${title}`,
		type,
	});
	return result.structuredContent.note;
}

// Waits a few milliseconds, so the next note gets a later time than the last one.
function nextMoment(): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, 5);
	});
}

describe("learn-mcp-step-02", () => {
	beforeEach(async () => {
		// Start every test with an empty notebook.
		const { keys } = await env.NOTES.list();
		await Promise.all(keys.map((key) => env.NOTES.delete(key.name)));
	});

	it("offers exactly four tools, each labelled as safe or destructive", async () => {
		const { tools } = await rpc<{
			tools: Array<{
				name: string;
				annotations: { readOnlyHint: boolean; destructiveHint?: boolean };
			}>;
		}>("tools/list", {});
		const labels = Object.fromEntries(
			tools.map(({ name, annotations }) => [
				name,
				[annotations.readOnlyHint, annotations.destructiveHint],
			]),
		);
		expect(labels).toEqual({
			list_notes: [true, undefined],
			get_note: [true, undefined],
			create_note: [false, false],
			delete_note: [false, true],
		});
	});

	it("saves a note that a later request can read in full", async () => {
		const note = await addNote("Karachi Foods");
		const result = await callTool<{ note: Note }>("get_note", { id: note.id });
		expect(result.structuredContent.note).toEqual(note);
		expect(result.content[0]?.text).toContain("Full text of Karachi Foods");
	});

	it("lists summaries without the full text", async () => {
		const note = await addNote("Karachi Foods");
		const result = await callTool<ListResult>("list_notes", {});
		const { text: _text, ...summary } = note;
		expect(result.structuredContent).toEqual({ notes: [summary], nextCursor: null });
		expect(result.content[0]?.text).not.toContain("Full text");
	});

	it("pages through every note once, newest first", async () => {
		for (const title of ["first", "second", "third"]) {
			await addNote(title);
			await nextMoment();
		}
		const page1 = (await callTool<ListResult>("list_notes", { limit: 2 })).structuredContent;
		const page2 = (await callTool<ListResult>("list_notes", { limit: 2, cursor: page1.nextCursor }))
			.structuredContent;
		expect(page1.notes.map((note) => note.title)).toEqual(["third", "second"]);
		expect(page2.notes.map((note) => note.title)).toEqual(["first"]);
		expect(page2.nextCursor).toBeNull();
	});

	it("finds an older note of one type behind newer notes of another", async () => {
		await addNote("the email", "email");
		await nextMoment();
		await addNote("a call");
		await addNote("another call");
		const result = await callTool<ListResult>("list_notes", { type: "email", limit: 1 });
		expect(result.structuredContent.notes.map((note) => note.title)).toEqual(["the email"]);
	});

	it("deletes only the chosen note", async () => {
		const keep = await addNote("keep");
		const remove = await addNote("remove");
		await callTool("delete_note", { id: remove.id });
		const { notes } = (await callTool<ListResult>("list_notes", {})).structuredContent;
		expect(notes.map((note) => note.id)).toEqual([keep.id]);
	});

	it.each(["get_note", "delete_note"])("%s says what to do when the ID is wrong", async (tool) => {
		const result = await callTool(tool, { id: "no-such-note" });
		expect(result.isError).toBe(true);
		expect(result.content[0]?.text).toContain("Use list_notes");
	});

	it("refuses a type outside the enum, names the allowed ones and saves nothing", async () => {
		const result = await callTool("create_note", { title: "t", text: "x", type: "phone call" });
		expect(result.isError).toBe(true);
		expect(result.content[0]?.text).toContain("meeting");
		expect((await env.NOTES.list()).keys).toHaveLength(0);
	});

	it("answers 404 outside /mcp", async () => {
		const response = await exports.default.fetch("https://example.com/");
		expect(response.status).toBe(404);
	});
});
