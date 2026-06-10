import { useScan } from "./hooks/useScan";
import { FolderPicker } from "./components/FolderPicker";
import { DiskTree } from "./components/DiskTree";
import { TopList } from "./components/TopList";
import "./App.css";

function App() {
  const { state, scan, reset } = useScan();

  const isScanning = state.kind === "scanning";

  return (
    <main className="app">
      <header className="app-header">
        <h1>ディスク容量アナライザー</h1>
        <div className="header-actions">
          <FolderPicker onSelect={scan} disabled={isScanning} />
          {state.kind !== "idle" && (
            <button onClick={reset} disabled={isScanning} className="reset-btn">
              リセット
            </button>
          )}
        </div>
      </header>

      {state.kind === "idle" && (
        <div className="empty-state">
          <p>フォルダを選択するとスキャンを開始します</p>
        </div>
      )}

      {state.kind === "scanning" && (
        <div className="scanning">
          <div className="progress-bar-wrap">
            <div className="progress-bar-indeterminate" />
          </div>
          <p className="scanning-count">
            スキャン中… {state.progress.scannedCount.toLocaleString()} 件処理済み
          </p>
          <p className="scanning-path" title={state.progress.currentPath}>
            {state.progress.currentPath}
          </p>
        </div>
      )}

      {state.kind === "error" && (
        <div className="error-box">
          <strong>エラー:</strong> {state.message}
        </div>
      )}

      {state.kind === "done" && (
        <div className="result">
          <section className="result-section">
            <h2 className="section-title">
              フォルダツリー（{state.result.name}）
            </h2>
            <div className="tree-wrap">
              <DiskTree entry={state.result} />
            </div>
          </section>
          <section className="result-section">
            <TopList root={state.result} />
          </section>
        </div>
      )}
    </main>
  );
}

export default App;
