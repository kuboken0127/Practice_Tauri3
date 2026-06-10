import { useState } from "react";
import { DiskEntry } from "../lib/types";
import { formatBytes } from "../lib/format";

interface Props {
  entry: DiskEntry;
  depth?: number;
  parentSize?: number;
}

export function DiskTree({ entry, depth = 0, parentSize }: Props) {
  const [expanded, setExpanded] = useState(depth < 2);

  const ratio = parentSize && parentSize > 0 ? entry.sizeBytes / parentSize : 1;
  const barWidth = Math.max(2, Math.round(ratio * 100));

  return (
    <div className="tree-node" style={{ paddingLeft: depth * 16 }}>
      <div
        className="tree-row"
        onClick={() => entry.isDir && setExpanded((v) => !v)}
        style={{ cursor: entry.isDir ? "pointer" : "default" }}
      >
        <span className="tree-toggle">
          {entry.isDir ? (expanded ? "▾" : "▸") : "　"}
        </span>
        <span className="tree-name" title={entry.path}>
          {entry.name}
        </span>
        <div className="tree-bar-wrap">
          <div className="tree-bar" style={{ width: `${barWidth}%` }} />
        </div>
        <span className="tree-size">{formatBytes(entry.sizeBytes)}</span>
      </div>

      {entry.isDir && expanded && entry.children.length > 0 && (
        <div>
          {entry.children.map((child) => (
            <DiskTree
              key={child.path}
              entry={child}
              depth={depth + 1}
              parentSize={entry.sizeBytes}
            />
          ))}
        </div>
      )}
    </div>
  );
}
