import { useCallback, useRef, useState } from "react";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { scanDirectory } from "../lib/api";
import { ScanProgress, ScanState } from "../lib/types";

export function useScan() {
  const [state, setState] = useState<ScanState>({ kind: "idle" });
  const unlistenRef = useRef<UnlistenFn | null>(null);

  const scan = useCallback(async (path: string) => {
    // 前回のリスナーをクリーンアップ
    if (unlistenRef.current) {
      unlistenRef.current();
      unlistenRef.current = null;
    }

    setState({ kind: "scanning", progress: { scannedCount: 0, currentPath: "" } });

    const unlisten = await listen<ScanProgress>("scan-progress", (event) => {
      setState({ kind: "scanning", progress: event.payload });
    });
    unlistenRef.current = unlisten;

    try {
      const result = await scanDirectory(path);
      setState({ kind: "done", result });
    } catch (e: unknown) {
      setState({ kind: "error", message: String(e) });
    } finally {
      unlisten();
      unlistenRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    if (unlistenRef.current) {
      unlistenRef.current();
      unlistenRef.current = null;
    }
    setState({ kind: "idle" });
  }, []);

  return { state, scan, reset };
}
