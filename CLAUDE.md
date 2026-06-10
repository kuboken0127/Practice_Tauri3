# CLAUDE.md — Tauri デスクトップアプリ開発ガイド

このファイルはプロジェクトの「憲法」。ここに書かれたルールは、ユーザーの個別指示がない限り常に従うこと。

## プロジェクト概要

<!-- TODO: アプリ名・目的を1〜3行で記述。例: -->
<!-- OmniGrep Next: Office/PDF全文検索ツールのTauri版。Windows配布、個人開発。 -->

## 技術スタック(バージョン固定)

- **Tauri 2.x**(v1ではない。後述の「v1混入禁止」を厳守)
- **Rust**(stable / edition 2021)
- **フロントエンド**: TypeScript (strict) + React + Vite
- **状態管理**: <!-- TODO: zustand / jotai など -->
- **DB**: SQLite(rusqlite または tauri-plugin-sql)
- 正確なバージョンは `src-tauri/Cargo.toml` と `package.json` を必ず参照すること。記憶にあるAPIとバージョンが食い違ったら、**コードベース側を正とする**。

## 🚨 最重要ルール(品質を落とさないための鉄則)

### 1. Tauri v1 のAPIを書かない

学習データにはv1の情報が多く混在している。以下はv1の痕跡なので**書いた時点で間違い**:

- ❌ `import { invoke } from '@tauri-apps/api/tauri'`
  ✅ `import { invoke } from '@tauri-apps/api/core'`
- ❌ `tauri.conf.json` の `allowlist`
  ✅ v2は `src-tauri/capabilities/*.json` で権限管理
- ❌ `tauri::api::dialog` などの組み込みAPI
  ✅ v2は公式プラグイン(`tauri-plugin-dialog` 等)+ JSバインディング
- ❌ `#[tauri::command]` 以外の独自IPC

APIのシグネチャに少しでも自信がなければ、**推測で書かずに**既存コードを grep するか、`docs.rs` / Tauri公式ドキュメントを確認する。

### 2. 検証なしで「完了」と言わない

コードを変更したら、報告の前に必ず以下を実行し、**全て通るまで自分で修正**する:

```bash
npm run check        # tsc --noEmit + eslint
cargo check --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings
```

- エラーが出たら、握りつぶさず根本原因を直す(`#[allow(...)]` や `// @ts-ignore` での回避は原則禁止。必要なら理由をコメントで明記)。
- UIの変更は `npm run tauri dev` での目視確認が必要な旨をユーザーに伝える。

### 3. 推測の連鎖をしない

- 存在を確認していないファイル・関数・型を前提にコードを書かない。先に `Read` / `Grep` で確認する。
- 依存クレート/パッケージの追加は、まず既存の依存で実現できないか確認し、追加する場合は理由を一言添える。
- わからないことは「わからない」と言い、調査するか、ユーザーに確認する。

## アーキテクチャ規約

```
src/                      # フロントエンド (TypeScript/React)
├── lib/api.ts            # invoke ラッパーを全てここに集約(直接invokeを散らさない)
├── lib/types.ts          # Rust側と対になる型定義
├── components/           # 表示専用。ロジックを持たせない
├── hooks/                # 状態・副作用
└── stores/               # グローバル状態

src-tauri/src/
├── main.rs / lib.rs      # エントリ。Builder設定のみ
├── commands/             # #[tauri::command] の薄い層。引数検証→services呼び出しのみ
├── services/             # ビジネスロジック本体(Tauri非依存。単体テスト可能に)
├── models/               # 構造体・enum(serde derive)
└── error.rs              # thiserror によるエラー型定義
```

- **commands は薄く、services を厚く**。ロジックをcommand関数に直書きしない(PySide6時代の models→engine→services→ui 分層と同じ思想)。
- Rust↔TSの型は1対1で対応させ、フィールド名は `#[serde(rename_all = "camelCase")]` で揃える。
- 新しいcommandを追加したら、`lib.rs` の `invoke_handler` への登録と `src/lib/api.ts` のラッパー追加を**必ずセットで**行う。片方だけの変更はバグ。

## Rust 規約

- エラーは `thiserror` で型定義し、commandの戻り値は `Result<T, AppError>`(`AppError` は `Serialize` 実装済み)。`unwrap()` / `expect()` は本番コードで禁止(テスト・初期化時のみ可)。
- 重い処理・ファイルIOは `async` command + `tokio::task::spawn_blocking`。UIスレッドをブロックしない。
- 共有状態は `tauri::State<Mutex<T>>`(短時間ロック)。ロック保持中に `.await` しない。
- `cargo fmt` 準拠。

## TypeScript 規約

- `strict: true`。`any` 禁止(やむを得ない場合は `unknown` + 絞り込み)。
- invoke呼び出しは必ず `src/lib/api.ts` 経由。コンポーネントから直接 `invoke()` しない。
- Tauriイベント(`listen`)はクリーンアップ(unlisten)を必ず実装する。

## Tauri 固有の注意

- **権限**: 新しいプラグインAPIを使う場合、`capabilities/default.json` への permission 追加を忘れない。「実行時に権限エラー」が出たらまずここを疑う。
- **プラグイン追加の手順**(3点セット):
  1. `cargo add tauri-plugin-xxx`(src-tauri内)
  2. `npm i @tauri-apps/plugin-xxx`
  3. `lib.rs` で `.plugin(tauri_plugin_xxx::init())` 登録 + capabilities に権限追加
- **Windowsターゲット**: パス区切り・長いパス・日本語ファイル名を常に考慮。パス操作は `std::path::PathBuf` を使い、文字列連結しない。
- ビルド成果物の確認は `npm run tauri build`(時間がかかるため、ユーザーの指示があるときのみ)。

## セッション運用(設計→機能別実装)

この開発は「全体設計セッション → 機能ごとの実装セッション」に分割して進める。あなたの記憶はセッションを跨いで残らないため、**引き継ぎはすべてファイル経由**で行う:

- `docs/ARCHITECTURE.md` — 全体設計とIPC契約。実装セッションはこれに**従う**(勝手に再設計しない)
- `docs/specs/F-xx.md` — 機能ごとの仕様書と受け入れ条件
- `docs/PROGRESS.md` — 進捗台帳。**セッション間引き継ぎの単一の真実**

ルール:

1. **セッション開始時**: ユーザーが `/resume` を打たなくても、実装作業に入る前に必ず `docs/PROGRESS.md` を読む。存在しない・空の場合はユーザーに確認する
2. **作業の区切りごと**(機能の状態変化、設計判断、問題発見のたび)に PROGRESS.md を即時更新する。セッション終了間際にまとめて書こうとしない(コンテキストが尽きると引き継ぎが消える)
3. **設計判断をしたら**必ず PROGRESS.md の決定事項ログに理由つきで記録する。記録のない判断は次のセッションで蒸し返される
4. ARCHITECTURE.md と実装が食い違ったら、黙ってどちらかに合わせず、ユーザーに報告して文書側を更新する
5. 1セッション = 原則1機能(F-xx)。スコープ外の機能のコードは触らない
6. コンテキストが残り少ないと感じたら、新しい作業を始めず `/handoff` 相当の引き継ぎ書き込みを優先する

## 作業の進め方

1. **3ファイル以上に影響する変更**は、いきなり書かず先に計画(変更ファイル一覧と方針)を提示して承認を得る。`/plan` コマンド参照。
2. 1回の作業単位は小さく。大改修は段階に分割し、各段階で `npm run check` + `cargo check` を通す。
3. 既存コードのスタイル・命名に合わせる。リファクタリングは依頼されたスコープ外で勝手にやらない。
4. 完了報告には「変更したファイル」「実行した検証コマンドと結果」を含める。

## よく使うコマンド

```bash
npm run tauri dev      # 開発起動
npm run check          # TS型チェック + lint
cargo check --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings
cargo test  --manifest-path src-tauri/Cargo.toml
npm run tauri build    # リリースビルド(指示があるときのみ)
```

## やってはいけないこと

- Tauri v1 のAPI・設定スキーマを書く
- 検証コマンドを実行せずに完了報告する
- `unwrap()` / `any` / `@ts-ignore` での誤魔化し
- 依頼されていない大規模リファクタ・依存追加
- `capabilities` を `"*"` のような広い権限で済ませる
- 機密情報(APIキー等)のハードコード
