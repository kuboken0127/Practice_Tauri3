use std::path::PathBuf;
use tauri::AppHandle;

use crate::{error::AppError, models::DiskEntry, services::scanner};

#[tauri::command]
pub async fn scan_directory(
    path: String,
    app: AppHandle,
) -> Result<DiskEntry, AppError> {
    let root = PathBuf::from(&path);
    if !root.exists() {
        return Err(AppError::InvalidPath(format!("Path does not exist: {path}")));
    }
    if !root.is_dir() {
        return Err(AppError::InvalidPath(format!("Path is not a directory: {path}")));
    }

    let result = tokio::task::spawn_blocking(move || scanner::scan_dir(&root, &app))
        .await
        .map_err(|e| AppError::Io(std::io::Error::other(e)))?;

    result.map_err(AppError::Io)
}
