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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/38 backdrop-blur-[6px] sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-[460px] sm:max-w-[520px] max-h-[92dvh] overflow-y-auto overscroll-contain no-scrollbar nexo-glass-modal rounded-t-[34px] sm:rounded-[34px] border-t sm:border animate-nexo-slide-up safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Indicador táctil de hoja móvil */}
        <div aria-hidden="true" className="sm:hidden pt-3 flex justify-center">
          <span className="w-11 h-1.5 rounded-full bg-ink/18 dark:bg-white/24" />
        </div>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 pt-3 sm:pt-4 pb-3 bg-[#FAF8F5]/82 dark:bg-[#1B1815]/82 backdrop-blur-lg border-b border-line/55 dark:border-white/8">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold text-ink dark:text-night-ink leading-tight truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[12px] text-ink-soft dark:text-night-muted mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full nexo-glass-chip border flex items-center justify-center text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink nexo-tactile shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
