use std::{cmp::Reverse, path::Path};
use tauri::{AppHandle, Emitter};
use walkdir::WalkDir;

use crate::models::{DiskEntry, ScanProgress};

const MAX_CHILDREN: usize = 20;
const MAX_DEPTH: usize = 10;

pub fn scan_dir(root: &Path, app: &AppHandle) -> Result<DiskEntry, std::io::Error> {
    // まず全エントリをフラットに収集し、ディレクトリサイズを集計する
    let mut scanned_count: u64 = 0;

    // ルート直下の1階層のみ子として返す（再帰的に集計）
    let root_size = collect_size(root, app, &mut scanned_count);

    let name = root
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| root.to_string_lossy().into_owned());

    let children = build_children(root, app, &mut scanned_count, 1);

    Ok(DiskEntry {
        name,
        path: root.to_string_lossy().into_owned(),
        size_bytes: root_size,
        is_dir: true,
        children,
    })
}

/// パス以下の全バイト数を合計して返す（進捗イベントも emit）
fn collect_size(path: &Path, app: &AppHandle, count: &mut u64) -> u64 {
    let mut total: u64 = 0;
    for entry in WalkDir::new(path)
        .max_depth(MAX_DEPTH)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        if let Ok(meta) = entry.metadata() {
            if meta.is_file() {
                total += meta.len();
            }
        }
        *count += 1;
        if (*count).is_multiple_of(500) {
            let _ = app.emit(
                "scan-progress",
                ScanProgress {
                    scanned_count: *count,
                    current_path: entry.path().to_string_lossy().into_owned(),
                },
            );
        }
    }
    total
}

/// depth階層目の子エントリをビルドして返す
fn build_children(
    dir: &Path,
    app: &AppHandle,
    count: &mut u64,
    depth: usize,
) -> Vec<DiskEntry> {
    if depth > MAX_DEPTH {
        return vec![];
    }

    let read_dir = match std::fs::read_dir(dir) {
        Ok(rd) => rd,
        Err(_) => return vec![],
    };

    let mut entries: Vec<DiskEntry> = read_dir
        .filter_map(|e| e.ok())
        .filter_map(|e| {
            let meta = e.metadata().ok()?;
            let path = e.path();
            let name = e.file_name().to_string_lossy().into_owned();
            let path_str = path.to_string_lossy().into_owned();

            *count += 1;
            if (*count).is_multiple_of(500) {
                let _ = app.emit(
                    "scan-progress",
                    ScanProgress {
                        scanned_count: *count,
                        current_path: path_str.clone(),
                    },
                );
            }

            if meta.is_dir() {
                let size = collect_size(&path, app, count);
                let children = build_children(&path, app, count, depth + 1);
                Some(DiskEntry {
                    name,
                    path: path_str,
                    size_bytes: size,
                    is_dir: true,
                    children,
                })
            } else {
                Some(DiskEntry {
                    name,
                    path: path_str,
                    size_bytes: meta.len(),
                    is_dir: false,
                    children: vec![],
                })
            }
        })
        .collect();

    // サイズ降順でソートし、上位 MAX_CHILDREN 件のみ返す
    entries.sort_by_key(|b| Reverse(b.size_bytes));
    entries.truncate(MAX_CHILDREN);
    entries
}
