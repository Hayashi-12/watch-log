// ============================================
// BackupSection.jsx - 記録のバックアップ（書き出し・読み込み）
//
// 【解説】コンポーネントの分割
// マイリストのファイルが長くなりすぎないよう、
// バックアップ機能を別のコンポーネントに切り出しています。
// 記録の一覧（items）は親から受け取り、
// 読み込みで記録が変わったら onImport で親に知らせます。
// ============================================

import { useRef } from 'react';
import { createBackup, backupFileName, parseBackup, mergeItems } from '../utils/backup';

function BackupSection({ items, onImport, onMessage }) {
  // 【解説】useRef
  // 見た目を変えずに DOM 要素（ここではファイル選択欄）を直接操作するために使う
  const fileInputRef = useRef(null);

  // ------------------------------------------
  // 書き出し
  //
  // 【解説】ファイルのダウンロード
  // Blob（ファイルの中身）から一時的なURLを作り、
  // <a download> をクリックしたことにして保存させます。
  // ------------------------------------------
  function handleExport() {
    const blob = new Blob([createBackup(items)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = backupFileName();
    link.click();

    URL.revokeObjectURL(url); // 使い終わったURLを解放
    onMessage(`✓ ${items.length}件の記録を書き出しました`);
  }

  // ------------------------------------------
  // 読み込み
  // ------------------------------------------
  async function handleFileChange(e) {
    const file = e.target.files[0];
    e.target.value = ''; // 同じファイルをもう一度選べるようにリセット
    if (!file) return;

    try {
      const text = await file.text();
      const { items: imported, skipped } = parseBackup(text);

      const ok = window.confirm(
        `${imported.length}件の記録を読み込みます。\n同じ作品の記録は、読み込んだ内容で上書きされます。よろしいですか？`
      );
      if (!ok) return;

      const { items: merged, added, updated } = mergeItems(items, imported);
      onImport(merged);

      let message = `✓ 読み込みました（追加 ${added}件・上書き ${updated}件）`;
      if (skipped > 0) message += `／読み込めないデータ ${skipped}件はスキップ`;
      onMessage(message);
    } catch (error) {
      onMessage(`⚠ ${error.message}`, 'error');
    }
  }

  return (
    <section className="backup-section">
      <h3>💾 データのバックアップ</h3>
      <p>
        記録はこのブラウザの中だけに保存されています。
        ファイルに書き出しておくと、別の端末への移行や、データが消えたときの復元に使えます。
      </p>
      <div className="backup-actions">
        <button className="btn-backup" onClick={handleExport} disabled={items.length === 0}>
          ⬇ 書き出す
        </button>
        <button className="btn-backup" onClick={() => fileInputRef.current.click()}>
          ⬆ 読み込む
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          hidden
          data-testid="backup-file-input"
        />
      </div>
    </section>
  );
}

export default BackupSection;
