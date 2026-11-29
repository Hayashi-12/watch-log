import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MyListPage from './MyListPage';
import { saveItems, loadItems } from '../utils/storage';
import { makeItem } from '../test/factories';
import type { WatchItem } from '../types';

// ------------------------------------------
// 【解説】MemoryRouter
// MyListPage は useNavigate を使うので Router の中で描画する必要があります。
// テストではブラウザのURLを使わない MemoryRouter を使います。
// ------------------------------------------
function renderPage() {
  return render(
    <MemoryRouter>
      <MyListPage />
    </MemoryRouter>
  );
}

describe('MyListPage', () => {
  it('記録が無いときは空の案内を表示する', () => {
    renderPage();
    expect(screen.getByText('まだ記録がありません')).toBeInTheDocument();
  });

  it('タブに「観た」「観たい」それぞれの件数を表示する', () => {
    saveItems([
      makeItem({ id: 1, media_type: 'movie', title: 'A', status: 'watched' }),
      makeItem({ id: 2, media_type: 'movie', title: 'B', status: 'watched' }),
      makeItem({ id: 3, media_type: 'tv', title: 'C', status: 'watchlist' }),
    ]);
    renderPage();

    expect(screen.getByRole('button', { name: '観た 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '観たい 1' })).toBeInTheDocument();
  });

  it('保存日が新しい順に並べる', () => {
    saveItems([
      makeItem({ id: 1, media_type: 'movie', title: '古い作品', status: 'watched', savedAt: '2025-01-01T00:00:00Z' }),
      makeItem({ id: 2, media_type: 'movie', title: '新しい作品', status: 'watched', savedAt: '2025-06-01T00:00:00Z' }),
    ]);
    renderPage();

    const titles = screen.getAllByText(/作品$/).map((el) => el.textContent);
    expect(titles).toEqual(['新しい作品', '古い作品']);
  });

  it('タブを切り替えると「観たい」の作品だけを表示する', async () => {
    saveItems([
      makeItem({ id: 1, media_type: 'movie', title: '観た作品', status: 'watched' }),
      makeItem({ id: 2, media_type: 'movie', title: '観たい作品', status: 'watchlist' }),
    ]);
    renderPage();

    await userEvent.click(screen.getByRole('button', { name: '観たい 1' }));
    expect(screen.getByRole('button', { name: '観たい 1' })).toHaveAttribute('aria-pressed', 'true');

    expect(screen.getByText('観たい作品')).toBeInTheDocument();
    expect(screen.queryByText('観た作品')).not.toBeInTheDocument();
  });

  it('同じ id の映画とTVを両方表示できる', () => {
    saveItems([
      makeItem({ id: 1399, media_type: 'movie', title: '映画版', status: 'watched' }),
      makeItem({ id: 1399, media_type: 'tv', title: 'ドラマ版', status: 'watched' }),
    ]);
    renderPage();

    expect(screen.getByText('映画版')).toBeInTheDocument();
    expect(screen.getByText('ドラマ版')).toBeInTheDocument();
  });

  // ------------------------------------------
  // 並び替え・絞り込み
  // ------------------------------------------
  const sample: WatchItem[] = [
    makeItem({ id: 1, media_type: 'movie', title: '映画A', status: 'watched', rating: 3, savedAt: '2025-03-01T00:00:00Z', tags: ['泣ける'] }),
    makeItem({ id: 2, media_type: 'tv', title: 'ドラマB', status: 'watched', rating: 5, savedAt: '2025-01-01T00:00:00Z', tags: ['一気見'] }),
    makeItem({ id: 3, media_type: 'movie', title: '映画C', status: 'watched', rating: 4, savedAt: '2025-02-01T00:00:00Z', tags: ['泣ける'] }),
  ];

  const titles = () =>
    screen.getAllByText(/^(映画|ドラマ)[A-Z]$/).map((el) => el.textContent);

  it('並び替えを「評価が高い順」にすると評価の順に並ぶ', async () => {
    saveItems(sample);
    renderPage();

    expect(titles()).toEqual(['映画A', '映画C', 'ドラマB']); // 初期値は保存日が新しい順
    await userEvent.selectOptions(screen.getByRole('combobox', { name: '並び替え' }), 'rating');
    expect(titles()).toEqual(['ドラマB', '映画C', '映画A']);
  });

  it('種類で「ドラマ」を選ぶとドラマだけを表示し、件数を表示する', async () => {
    saveItems(sample);
    renderPage();

    const typeGroup = screen.getByRole('group', { name: '種類で絞り込み' });
    await userEvent.click(within(typeGroup).getByRole('button', { name: 'ドラマ' }));

    expect(titles()).toEqual(['ドラマB']);
    expect(screen.getByText(/1件 \/ 3件/)).toBeInTheDocument();
  });

  it('タグを押すとそのタグの作品だけになり、もう一度押すと解除される', async () => {
    saveItems(sample);
    renderPage();

    const tagButton = screen.getByRole('button', { name: '#泣ける' });
    await userEvent.click(tagButton);
    expect(titles()).toEqual(['映画A', '映画C']);

    await userEvent.click(tagButton);
    expect(titles()).toHaveLength(3);
  });

  it('条件に合う作品が無ければ案内を表示し、解除ボタンで元に戻る', async () => {
    saveItems(sample);
    renderPage();

    await userEvent.click(screen.getByRole('button', { name: '#一気見' }));
    const typeGroup = screen.getByRole('group', { name: '種類で絞り込み' });
    await userEvent.click(within(typeGroup).getByRole('button', { name: '映画' }));

    expect(screen.getByText('条件に合う作品がありません')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: '絞り込みを解除' })[0]);
    expect(titles()).toHaveLength(3);
  });

  // ------------------------------------------
  // バックアップ
  // ------------------------------------------
  it('「書き出す」で JSON ファイルのダウンロードを開始する', async () => {
    saveItems(sample);
    // jsdom には createObjectURL が無いので、テストの間だけ偽物を用意する
    const createObjectURL = vi.fn((blob: Blob) => (blob ? 'blob:test' : ''));
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: '記録を書き出す' }));

      expect(click).toHaveBeenCalled();
      const blob = createObjectURL.mock.calls[0][0];
      expect(JSON.parse(await blob.text()).items).toHaveLength(3);
      expect(screen.getByText('3件の記録を書き出しました')).toBeInTheDocument();
    } finally {
      // テスト用に足したものを消して、元の状態に戻す
      Reflect.deleteProperty(URL, 'createObjectURL');
      Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  });

  it('記録が無いときは「書き出す」を押せない', () => {
    renderPage();
    expect(screen.getByRole('button', { name: '記録を書き出す' })).toBeDisabled();
  });

  it('バックアップを読み込むと記録が追加・保存され、一覧に表示される', async () => {
    saveItems([sample[0]]);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage();

    const file = new File(
      [JSON.stringify({ app: 'WatchLog', version: 1, items: [sample[1], { ...sample[0], rating: 1 }] })],
      'backup.json',
      { type: 'application/json' }
    );
    await userEvent.upload(screen.getByTestId('backup-file-input'), file);

    expect(await screen.findByText('読み込みました（追加 1件・上書き 1件）')).toBeInTheDocument();
    expect(screen.getByText('ドラマB')).toBeInTheDocument();
    expect(loadItems()).toHaveLength(2);
    expect(loadItems().find((m) => m.id === 1)?.rating).toBe(1);
  });

  it('読み込みの確認でキャンセルすると何も変わらない', async () => {
    saveItems([sample[0]]);
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderPage();

    const file = new File([JSON.stringify([sample[1]])], 'backup.json', { type: 'application/json' });
    await userEvent.upload(screen.getByTestId('backup-file-input'), file);

    expect(window.confirm).toHaveBeenCalled();
    expect(loadItems()).toHaveLength(1);
  });

  it('不正なファイルを読み込むとエラーを表示する', async () => {
    renderPage();

    const file = new File(['壊れたデータ'], 'broken.json', { type: 'application/json' });
    await userEvent.upload(screen.getByTestId('backup-file-input'), file);

    expect(await screen.findByText('JSON ファイルとして読み込めませんでした')).toBeInTheDocument();
    expect(loadItems()).toEqual([]);
  });
});
