// ============================================
// BackupSection.tsx - 記録のバックアップ（書き出し・読み込み）
//
// 【解説】コンポーネントの分割
// マイリストのファイルが長くなりすぎないよう、
// バックアップ機能を別のコンポーネントに切り出しています。
// 記録の一覧（items）は親から受け取り、
// 読み込みで記録が変わったら onImport で親に知らせます。
// ============================================

import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import { Download, Upload, ChevronRight } from 'lucide-react';
import { createBackup, backupFileName, parseBackup, mergeItems } from '../utils/backup';
import type { WatchItem } from '../types';
import type { ToastType } from './ui/Toast';

// 【解説】props の型
// 親（MyListPage）から受け取る値と関数の形を定義します。
// 関数は「(引数: 型) => 戻り値の型」で書きます。
interface BackupSectionProps {
  items: WatchItem[];
  onImport: (items: WatchItem[]) => void;
  onMessage: (text: string, type?: ToastType) => void;
}

function BackupSection({ items, onImport, onMessage }: BackupSectionProps) {
  // 【解説】useRef
  // 見た目を変えずに DOM 要素（ここではファイル選択欄）を直接操作するために使う
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    onMessage(`${items.length}件の記録を書き出しました`);
  }

  // ------------------------------------------
  // 読み込み
  // ------------------------------------------
  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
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

      let message = `読み込みました（追加 ${added}件・上書き ${updated}件）`;
      if (skipped > 0) message += `／読み込めないデータ ${skipped}件はスキップ`;
      onMessage(message);
    } catch (error) {
      // 【解説】catch の error は unknown 型。Error かどうか確かめてから message を使う
      const message = error instanceof Error ? error.message : '読み込みに失敗しました';
      onMessage(message, 'error');
    }
  }

  // iOS の設定画面のような「アクション行」のリスト
  return (
    <section className="group" aria-labelledby="backup-heading">
      <h2 className="group-title" id="backup-heading">バックアップ</h2>
      <div className="group-card">
        <button className="list-row action-row" onClick={handleExport} disabled={items.length === 0}>
          <span className="action-row-icon blue" aria-hidden="true">
            <Download size={17} strokeWidth={2.2} />
          </span>
          <span className="list-body">記録を書き出す</span>
          <ChevronRight className="list-chevron" size={18} aria-hidden="true" />
        </button>
        <button className="list-row action-row" onClick={() => fileInputRef.current?.click()}>
          <span className="action-row-icon green" aria-hidden="true">
            <Upload size={17} strokeWidth={2.2} />
          </span>
          <span className="list-body">ファイルから読み込む</span>
          <ChevronRight className="list-chevron" size={18} aria-hidden="true" />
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
      <p className="group-footer">
        記録はこのブラウザの中だけに保存されています。JSON ファイルに書き出しておくと、
        別の端末への移行や、データが消えたときの復元に使えます。
      </p>
    </section>
  );
}

export default BackupSection;
