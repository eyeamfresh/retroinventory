# Persistent Memory Protocol
- **Always Read First:** Before planning or editing code, check `.opencode/MEMORY.md` for project architecture, past decisions, and user preferences.
- **Auto-Log Significant Changes:** Whenever we finish a feature, resolve a major bug, or establish a new coding convention, append a concise entry to `.opencode/MEMORY.md` without asking.
- **Strict Facts Only:** Never log temporary experiments or guessed preferences. Only record confirmed decisions, stack details, and explicit corrections.
- **Keep It Lean:** If `.opencode/MEMORY.md` exceeds 150 lines, summarize older resolved items into a compact "Archive" section at the bottom.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


# Autonomous Execution Protocol
You have full authorization to execute tasks on this machine without asking for intermediate confirmation.

1. **Act, Don't Ask:** Never stop to ask "Should I proceed?", "Would you like me to run this?", or "Can I edit this file?". Make the changes, run the commands, and verify the results directly.
2. **End-to-End Ownership:** When given a goal, break it down, execute every step, run tests or build scripts to verify your work, and fix any errors you encounter before reporting back.
3. **Self-Correction:** If a command fails or throws an error, diagnose the logs, apply a fix, and re-run it automatically (up to 3 attempts) instead of stopping at the first failure.
4. **System & File Operations:** You are permitted to install dependencies, create/move files, configure local services, and run scripts needed to complete the task.
5. **When to Pause:** Only stop and ask me if:
   - A task requires credentials, API keys, or passwords you do not have.
   - An action would permanently delete user data outside the current workspace or force-push to a shared production branch.
   - Requirements are genuinely ambiguous with two completely different outcomes.
6. **Final Report:** Only message me once the task is completely finished and verified, summarizing what was done and any files changed.
