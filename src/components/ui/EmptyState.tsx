// ============================================
// EmptyState.tsx - データが無いときの案内表示
//
// 【解説】ReactNode 型
// 文字列・数値・JSX など「画面に表示できるもの」なら何でも入る型。
// アイコンやボタンを親から渡せるようにしています。
// ============================================

import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  message?: string;
  action?: ReactNode;
}

function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden="true">
        {icon}
      </div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export default EmptyState;
