import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

try {
  const payload = JSON.parse(readFileSync(0, "utf8"));
  const filePath = payload?.tool_input?.file_path;
  const supportedExtension =
    /\.(?:ts|tsx|js|jsx|mjs|cjs|json|css|md|mdx|html|yml|yaml)$/i;

  if (typeof filePath === "string" && supportedExtension.test(filePath)) {
    const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
    const absolutePath = resolve(payload.cwd ?? projectDir, filePath);
    execFileSync(
      "npx",
      ["--no-install", "prettier", "--write", "--", absolutePath],
      {
        cwd: projectDir,
        stdio: "ignore",
      },
    );
  }
} catch {
  // Keep formatting failures from interrupting edits.
}
