# F-XX: <機能名>

> 1機能=1セッションの実装単位。設計セッションで作成し、実装セッションのClaudeへの指示書となる。

## 目的(1〜2行)

## スコープ

- やること:
- やらないこと:

## 関連するIPC契約

<!-- ARCHITECTURE.md §5 から該当commandを転記 or 参照 -->

## 実装するファイル

- [ ] src-tauri/src/services/xxx.rs
- [ ] src-tauri/src/commands/xxx.rs
- [ ] src/lib/api.ts(ラッパー追加)
- [ ] src/components/Xxx.tsx

## 受け入れ条件(これを全て満たしたら✅完了)

- [ ] <!-- 例: 「.xlsx を指定して検索するとセル内容のヒットが一覧表示される」 -->
- [ ] `npm run check` / `cargo clippy -D warnings` / `cargo test` 全通過

## 補足・エッジケース

<!-- 日本語ファイル名、空入力、巨大ファイル など -->
