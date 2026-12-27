import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  subtitle?: string;
}

export function Modal({ open, onClose, title, subtitle, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-[460px] sm:max-w-[500px] max-h-[90dvh] overflow-y-auto no-scrollbar bg-cream dark:bg-night-surface rounded-t-[28px] sm:rounded-[28px] border-t sm:border border-line dark:border-night-line shadow-2xl animate-nexo-slide-up safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 pt-4 pb-3 bg-cream/95 dark:bg-night-surface/95 backdrop-blur-sm border-b border-line/60 dark:border-night-line/60">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold text-ink dark:text-[#F4EFEA] leading-tight truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[12px] text-ink-soft dark:text-[#A89F95] mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full bg-cream-deep dark:bg-night-elevated flex items-center justify-center text-ink-soft dark:text-[#B6ACA2] hover:text-ink dark:hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
