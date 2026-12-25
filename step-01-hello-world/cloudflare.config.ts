import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live while they are graded.
		name: "learn-mcp-step-01",
		// Today's date in UTC. Node.js compatibility is on by default from 2026-08-04, so no flag is needed.
		compatibilityDate: "2026-12-19",
		entrypoint,
		// Workers Logs keeps console output so you can debug the deployed server.
		// Traces are left off for now: they are optional and can add cost.
		observability: {
			enabled: true,
			logs: { enabled: true },
		},
	},
});
