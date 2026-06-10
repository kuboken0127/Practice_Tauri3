export interface DiskEntry {
  name: string;
  path: string;
  sizeBytes: number;
  isDir: boolean;
  children: DiskEntry[];
}

export interface ScanProgress {
  scannedCount: number;
  currentPath: string;
}

export type ScanState =
  | { kind: "idle" }
  | { kind: "scanning"; progress: ScanProgress }
  | { kind: "done"; result: DiskEntry }
  | { kind: "error"; message: string };
