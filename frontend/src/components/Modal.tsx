'use client';

import { useEffect } from 'react';

/** Hộp thoại đơn giản: đóng bằng nút ×, phím Esc hoặc bấm ra ngoài. */
export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`card flex max-h-[92vh] w-full flex-col gap-4 overflow-y-auto p-5 ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
        <div className="flex items-center justify-between">
          <b className="text-base">{title}</b>
          <button onClick={onClose} aria-label="Đóng" className="text-xl leading-none text-muted hover:text-ink">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Nút sao chép nhỏ đặt cạnh một giá trị. */
export function CopyButton({ value, label = 'Sao chép' }: { value: string; label?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        const btn = e.currentTarget;
        navigator.clipboard?.writeText(value).then(() => {
          btn.textContent = 'Đã chép';
          setTimeout(() => { btn.textContent = label; }, 1200);
        });
      }}
      className="shrink-0 rounded border border-line px-2 py-0.5 text-xs text-brand hover:border-brand"
    >
      {label}
    </button>
  );
}
