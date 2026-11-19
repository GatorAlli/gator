@AGENTS.md

The shared rules and project file structure live in `AGENTS.md`.

- The `PostToolUse` hook in `.claude/hooks/format.mjs` runs Prettier on supported files after `Edit`, `Write`, or `MultiEdit`.
- Project skills in `.claude/skills/` are symlinks to `.agents/skills/`.
