import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { deleteNote, listNotes } from "./notes.ts";

// A deliberately BAD tool, kept only for comparison with list_notes and delete_note.
// index.ts never imports it, so it is not part of the server. See TOOL-DESIGN.md.
export function registerBadExample(server: McpServer): void {
	server.registerTool(
		"process", // Vague: no word a user would say, such as "notes".
		{
			// No title, description, output schema or annotations.
			inputSchema: z.object({
				action: z.string().optional(), // Which actions exist? The model has to guess.
				data: z.string().optional(), // An ID? A search? Nothing says.
			}),
		},
		async ({ action, data }) => {
			if (action === "del") {
				// A read and a permanent delete share one tool, so the host can't tell them apart.
				await deleteNote(data ?? "");
				return { content: [{ type: "text", text: "ok" }] }; // Says ok even if nothing was deleted.
			}
			if (action !== "list") {
				throw new Error("ERR_400");
			} // Doesn't say what to do instead.
			const { notes } = await listNotes({ limit: 50 }); // Silently drops the rest.
			return { content: [{ type: "text", text: JSON.stringify(notes) }] };
		},
	);
}
