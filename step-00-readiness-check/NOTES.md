# Step 00 notes: Are You Ready? Readiness Check

Done when I have passed all 7 checks and documented them here.

Route: FDE Hackathon
Hours: in class 0 · at home 2.5 · total 2.5

## What I built and how to run it

I forked the bootcamp to `muzz547/learn-mcp-muzz`, cloned it with GitHub Desktop to `~/Documents/GitHub/learn-mcp-muzz`, and set up a Claude project with my local folder, my GitHub fork and instructions that tell Claude never to commit, push or deploy. Nothing to run yet: Step 01 builds the first server.

### Tool versions (19 Dec 2026, run in my Mac's Terminal)

| Tool | Version |
| --- | --- |
| node | v26.15.1 (upgraded from v24.19.0, which was older than 24.22.1) |
| npm | 12.2.2 |
| git | 2.54.0 (Apple Git-157) |
| npx cf | 1.2.0 |

Bootcamp skills: build-mcp-server works from the repo's `.claude/skills/`. work-checker self-test 38 of 38 passed, practice-questions self-test 29 of 29 passed (run by Claude).

## My decisions

- I installed Node 26 (the current LTS line) instead of the newest Node 24. The checklist asks for Node 24 or later, so this is allowed; if a tool misbehaves later, the Node version is the first thing to check.

## Readiness checks

| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | Passed (finished when I commit, tag `step-00-done` and push this file) | |
| 2. The terminal | Passed after reading (versions fine; needed the explanation of why a new window loses an environment variable) | Field guide F0, Keys on your computer |
| 3. Reading TypeScript | Not yet: to retake after reading | To read: 13.1, 13.3, 13.6, 14.2, 14.4, 14.5, 14.8, 14.9 |
| 4. HTTP, JSON and APIs | Passed | |
| 5. SQL basics | Not yet: to retake after reading | To read: 19.2, 19.3 |
| 6. Keeping secrets safe | Passed after reading (deployed secrets come from `cf workers secrets update`; a leaked key is rotated first) | To read: 17.8, Where do the secrets live? |
| 7. Working with Claude in a Claude project | Passed | |

## Reflection

- What I learned: I have learned to read typscript, call apis, terminal commands, SQL basics and how to keep secrets safely
- What was hard, and how I got past it: typscript, I got past by practicing
- What I will learn next on my own: I will learn SQL more
