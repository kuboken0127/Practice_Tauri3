新しい Tauri command を追加してください。以下の5点セットを**漏れなく**実装すること(片方だけの変更はバグです):

1. `src-tauri/src/commands/` に `#[tauri::command]` 関数を追加(薄く保ち、ロジックは services へ)
2. 必要なら `src-tauri/src/services/` にロジック本体を実装(Tauri非依存、テスト可能に)
3. `lib.rs` の `invoke_handler![...]` に登録
4. `src/lib/api.ts` に型付きラッパー関数を追加(`src/lib/types.ts` の型も更新)
5. 戻り値は `Result<T, AppError>`、構造体は `#[serde(rename_all = "camelCase")]`

実装後、`cargo check` と `npx tsc --noEmit` を通してから報告すること。

追加する command: $ARGUMENTS
