// ============================================
// Toast.tsx - 画面下に一時的に出る通知
//
// 【解説】role="status"
// 読み上げソフトに「この部分の文字が変わったら読み上げて」と伝える指定。
// 目が見えにくい人にも「保存しました」が伝わります。
// ============================================

import { CircleCheck, CircleAlert } from 'lucide-react';

export type ToastType = 'success' | 'error';

interface ToastProps {
  message: string;
  type?: ToastType;
}

function Toast({ message, type = 'success' }: ToastProps) {
  const Icon = type === 'error' ? CircleAlert : CircleCheck;
  return (
    <div className={`toast ${type === 'error' ? 'error' : ''}`} role="status">
      <Icon size={18} aria-hidden="true" />
      {message}
    </div>
  );
}

export default Toast;
