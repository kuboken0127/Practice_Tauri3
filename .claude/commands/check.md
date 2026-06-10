プロジェクト全体の検証を実行し、エラーがあれば全て修正してください。

実行するコマンド(順に):

1. `npx tsc --noEmit`
2. `npx eslint src/`(設定があれば)
3. `cargo check --manifest-path src-tauri/Cargo.toml`
4. `cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings`
5. `cargo test --manifest-path src-tauri/Cargo.toml`

ルール:

- エラーは `@ts-ignore` や `#[allow]` で隠さず根本原因を修正する
- 修正したら該当コマンドを再実行し、全てグリーンになるまで繰り返す
- 最後に「実行したコマンド / 修正した内容 / 最終結果」をまとめて報告する
