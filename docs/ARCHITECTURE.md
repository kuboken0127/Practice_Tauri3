# ARCHITECTURE.md — 全体設計書

> 設計セッションの成果物。実装セッションのClaudeはこれを**前提として従う**(勝手に再設計しない)。
> 設計変更が必要になったら、実装の中で黙って変えず、PROGRESS.md の決定事項ログに理由を記録した上で本書を更新する。

## 1. アプリ概要と非機能要件

- 目的: 指定したExcelマクロファイル（.xlsm/.xlsb/.xls）からVBAモジュールを全て抽出し、指定フォルダにモジュールごとのテキストファイルとして保存する
- ターゲット: Windows 10/11、日本語環境、オフライン動作必須（ExcelのCOMオートメーション不要）
- 対応形式: `.xlsm`（ZIP+OLE）、`.xlsb`（ZIP+OLE）、`.xls`（OLE直接）
- 性能要件: 通常規模のExcelファイル（VBAモジュール数十個以下）を数秒以内に処理

## 2. 全体構成図

```
[Frontend: React]
  ├── ファイル選択（tauri-plugin-dialog）
  ├── 出力フォルダ選択（tauri-plugin-dialog）
  └── 抽出実行ボタン → invoke("extract_vba")

[Tauri Core]
  └── commands/vba.rs → extract_vba(excel_path, output_dir)

[services/vba_extractor.rs]
  ├── xlsm/xlsb: ZIP展開 → vbaProject.bin 取得
  ├── xls: ファイルをOLEとして直接開く
  ├── CFBコンテナから VBA/VBA/<ModuleName> ストリーム列挙
  ├── VBAソースオフセット解析（MODULEOFFSET）→ 圧縮ソース展開（zlib deflate）
  └── encoding_rs で CP1252/ShiftJIS → UTF-8 変換 → ファイル書き出し

[出力]
  output_dir/
  ├── Module1.bas
  ├── ThisWorkbook.cls
  ├── Sheet1.cls
  └── UserForm1.frm
```

## 3. モジュール分割と責務

| モジュール | 場所 | 責務 | 依存してよいもの |
|-----------|------|------|----------------|
| commands/vba.rs | src-tauri/src/commands/ | IPC受口。引数検証と services 委譲のみ | services, models |
| services/vba_extractor.rs | src-tauri/src/services/ | VBA抽出ロジック本体（Tauri非依存） | models のみ |
| models/mod.rs | src-tauri/src/models/ | ExtractedModule 構造体 | なし |
| error.rs | src-tauri/src/error.rs | AppError（thiserror） | なし |

## 4. データモデル

### Rust 構造体

```rust
// models/mod.rs
#[derive(Debug, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExtractedModule {
    pub name: String,       // モジュール名
    pub module_type: String, // "bas" / "cls" / "frm"
    pub source: String,     // UTF-8変換後のソース
}

// commands/vba.rs の戻り値
#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExtractResult {
    pub modules: Vec<ExtractedModule>,
    pub saved_paths: Vec<String>,
}
```

### TypeScript 型（src/lib/types.ts と対応）

```typescript
interface ExtractedModule {
  name: string;
  moduleType: string;
  source: string;
}
interface ExtractResult {
  modules: ExtractedModule[];
  savedPaths: string[];
}
```

## 5. IPC契約（command一覧）

| command名 | 引数 | 戻り値 | 担当機能 |
|-----------|------|--------|---------|
| `extract_vba` | `excel_path: String, output_dir: String` | `Result<ExtractResult, String>` | VBA抽出と保存 |

## 6. 機能分割とセッション計画

| ID | 機能 | 依存 | 想定規模 |
|----|------|------|---------|
| F-01 | VBA抽出・保存（Rust + React UI） | なし | 中 |

## 7. 横断的な方針

- エラー処理: `thiserror` による `AppError` 一本化。command は `Result<T, String>` で返す（JSに渡すため）
- ログ: 開発中は `eprintln!` のみ。本番ログ基盤は今回スコープ外
- 設定の永続化: 今回スコープ外（前回のパス記憶等は将来拡張）
- テスト方針: services 層は単体テスト対象。test用の最小 .xlsm を fixtures/ に配置

## 8. VBA抽出の技術詳細

`.xlsm` / `.xlsb` は ZIP アーカイブ。内部の `xl/vbaProject.bin` が OLE2 Compound File Binary。
`.xls` はファイル自体が OLE2 Compound File Binary。

OLE2 内部パス:
- `VBA/VBA/<ModuleName>` — 各モジュールのストリーム
- `VBA/VBA/_VBA_PROJECT` — プロジェクト情報
- `VBA/VBA/dir` — ディレクトリストリーム（モジュール名・型・オフセット等）

ソース抽出手順:
1. `dir` ストリームを zlib inflate（ウィンドウサイズ -15）
2. バイナリをパースして MODULENAME / MODULETYPE / MODULEOFFSET を取得
3. 各モジュールストリームを読み込み、`MODULEOFFSET` バイト以降を zlib inflate
4. `encoding_rs` で CP1252 → UTF-8 変換（日本語環境では ShiftJIS も試みる）
5. 拡張子: Standard=.bas, Class/Document=.cls, Form=.frm
