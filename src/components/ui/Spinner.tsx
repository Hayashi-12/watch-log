// ============================================
// Spinner.tsx - 読み込み中の表示（iOS のインジケーター風）
// ============================================

function Spinner({ label = '読み込み中…' }: { label?: string }) {
  return (
    <div className="spinner-wrap" role="status">
      <div className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export default Spinner;
