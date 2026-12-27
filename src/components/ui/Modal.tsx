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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[4px] sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-[460px] sm:max-w-[520px] max-h-[92dvh] overflow-y-auto overscroll-contain no-scrollbar nexo-glass-modal rounded-t-[30px] sm:rounded-[30px] border-t sm:border animate-nexo-slide-up safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Indicador táctil de hoja móvil */}
        <div aria-hidden="true" className="sm:hidden pt-2.5 flex justify-center">
          <span className="w-10 h-1 rounded-full bg-ink/20 dark:bg-white/25" />
        </div>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 pt-3 sm:pt-4 pb-3 bg-[#FAF8F5]/85 dark:bg-[#1B1815]/85 backdrop-blur-md border-b border-line/60 dark:border-night-line/70">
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
