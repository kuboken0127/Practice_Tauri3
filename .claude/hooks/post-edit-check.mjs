// .claude/hooks/post-edit-check.mjs
// Edit/Write 後に自動実行されるフック。
// 編集されたファイルの種類に応じて cargo check / tsc を走らせ、
// エラーがあれば exit code 2 で Claude にフィードバックする(Claudeが自動修正を試みる)。
// Windows / macOS / Linux 共通で動くよう Node で実装。
import { execSync } from "node:child_process";

let input = "";
process.stdin.setEncoding("utf8");
for await (const chunk of process.stdin) input += chunk;

let filePath = "";
try {
  const data = JSON.parse(input);
  filePath = data?.tool_input?.file_path ?? "";
} catch {
  process.exit(0);
}

function run(cmd) {
  try {
    execSync(cmd, { stdio: "pipe", timeout: 120_000 });
    return null;
  } catch (e) {
    return (e.stdout?.toString() ?? "") + (e.stderr?.toString() ?? "");
  }
}

let err = null;

if (filePath.endsWith(".rs")) {
  err = run("cargo check --manifest-path src-tauri/Cargo.toml --message-format short");
} else if (/\.(ts|tsx)$/.test(filePath)) {
  err = run("npx tsc --noEmit");
}

if (err) {
  // exit 2: stderr の内容が Claude に渡り、自動で修正ループに入る
  console.error(err.slice(0, 4000));
  process.exit(2);
}
process.exit(0);
