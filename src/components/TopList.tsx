import { DiskEntry } from "../lib/types";
import { formatBytes } from "../lib/format";

interface Props {
  root: DiskEntry;
  topN?: number;
}

function flatten(entry: DiskEntry, result: DiskEntry[]) {
  result.push(entry);
  for (const child of entry.children) {
    flatten(child, result);
  }
}

export function TopList({ root, topN = 20 }: Props) {
  const all: DiskEntry[] = [];
  flatten(root, all);
  const sorted = [...all].sort((a, b) => b.sizeBytes - a.sizeBytes).slice(0, topN);
  const maxSize = sorted[0]?.sizeBytes ?? 1;

  return (
    <div className="top-list">
      <h2 className="section-title">サイズ上位 {topN} 件</h2>
      <table className="top-table">
        <thead>
          <tr>
            <th>#</th>
            <th>種別</th>
            <th>名前</th>
            <th>サイズ</th>
            <th>割合</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((entry, i) => {
            const pct = Math.round((entry.sizeBytes / maxSize) * 100);
            return (
              <tr key={entry.path}>
                <td className="col-rank">{i + 1}</td>
                <td className="col-type">{entry.isDir ? "📁" : "📄"}</td>
                <td className="col-name" title={entry.path}>
                  {entry.name}
                </td>
                <td className="col-size">{formatBytes(entry.sizeBytes)}</td>
                <td className="col-bar">
                  <div className="bar-wrap">
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
