import { invoke } from "@tauri-apps/api/core";
import { DiskEntry } from "./types";

export async function scanDirectory(path: string): Promise<DiskEntry> {
  return invoke<DiskEntry>("scan_directory", { path });
}
