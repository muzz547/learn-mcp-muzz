import { env } from "cloudflare:workers";
import { z } from "zod";

// One Zod schema per shape. Each gives us the TypeScript type, the runtime check
// and the JSON Schema the model sees, so the three can never disagree.
export const noteTypeSchema = z.enum(["call", "meeting", "email", "other"]);

export const noteSummarySchema = z.object({
	id: z.string(),
	title: z.string(),
	type: noteTypeSchema,
	createdAt: z.string().describe("When the note was saved, as an ISO 8601 UTC time"),
});

export const noteSchema = noteSummarySchema.extend({ text: z.string() });

export type NoteType = z.infer<typeof noteTypeSchema>;
export type NoteSummary = z.infer<typeof noteSummarySchema>;
export type Note = z.infer<typeof noteSchema>;

const KEY_PREFIX = "note:";

// Filtering by type may need several KV reads to fill a page. This caps the work per call.
const MAX_READS_PER_LIST = 10;

// KV lists keys in alphabetical order. Counting down from a far-future time makes
// newer notes sort first, and the random part keeps two notes from sharing an ID.
function newId(now: Date): string {
	const countdown = (9_999_999_999_999 - now.getTime()).toString().padStart(13, "0");
	return `${countdown}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function createNote(input: {
	title: string;
	text: string;
	type: NoteType;
}): Promise<Note> {
	const now = new Date();
	const note: Note = { id: newId(now), ...input, createdAt: now.toISOString() };
	const { text: _text, ...summary } = note;
	// The summary is also saved as KV metadata, which list() returns without opening each note.
	await env.NOTES.put(KEY_PREFIX + note.id, JSON.stringify(note), { metadata: summary });
	return note;
}

export async function getNote(id: string): Promise<Note | null> {
	const stored = await env.NOTES.get(KEY_PREFIX + id, "json");
	return stored === null ? null : noteSchema.parse(stored);
}

/** Deletes a note and returns it, or returns null if there was nothing to delete. */
export async function deleteNote(id: string): Promise<Note | null> {
	// KV's delete succeeds even for a key that doesn't exist, so look first.
	const note = await getNote(id);
	if (note) {
		await env.NOTES.delete(KEY_PREFIX + id);
	}
	return note;
}

export async function listNotes(options: {
	type?: NoteType | undefined;
	limit: number;
	cursor?: string | undefined;
}): Promise<{ notes: Array<NoteSummary>; nextCursor: string | null }> {
	const notes: Array<NoteSummary> = [];
	let cursor = options.cursor ?? null;

	for (let reads = 0; reads < MAX_READS_PER_LIST; reads++) {
		// Ask only for what is still missing, so the cursor never skips a matching note.
		const page = await env.NOTES.list({
			prefix: KEY_PREFIX,
			limit: options.limit - notes.length,
			cursor,
		});
		for (const key of page.keys) {
			const summary = noteSummarySchema.parse(key.metadata);
			if (!options.type || summary.type === options.type) {
				notes.push(summary);
			}
		}
		cursor = page.list_complete ? null : page.cursor;
		if (cursor === null || notes.length >= options.limit) {
			break;
		}
	}

	return { notes, nextCursor: cursor };
}
