import { open } from "@tauri-apps/plugin-dialog";

interface Props {
  onSelect: (path: string) => void;
  disabled: boolean;
}

export function FolderPicker({ onSelect, disabled }: Props) {
  async function handleClick() {
    const selected = await open({ directory: true, multiple: false });
    if (typeof selected === "string" && selected.length > 0) {
      onSelect(selected);
    }
  }

  return (
    <button onClick={handleClick} disabled={disabled} className="pick-btn">
      フォルダを選択してスキャン
    </button>
  );
}
