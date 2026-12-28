import { X } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { ProductGlyph } from '../ui/ProductGlyph';

export function ToastHost() {
  const { toasts, dismissToast } = useNexo();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-[4.5rem] left-1/2 -translate-x-1/2 w-full max-w-[400px] px-4 z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => {
        const toneClass =
          toast.tone === 'success'
            ? 'bg-sage/92 text-white border-sage/60 backdrop-blur-md'
            : toast.tone === 'accent'
            ? 'bg-ink/90 dark:bg-[#F4EFEA]/92 text-white dark:text-ink border-transparent backdrop-blur-md'
            : 'nexo-glass-modal text-ink dark:text-night-ink';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-nexo-pop flex items-center gap-2.5 px-4 py-2.5 rounded-[26px] border shadow-lg text-[13px] font-medium ${toneClass}`}
          >
            {toast.emoji &&
              (toast.emoji.startsWith('svg:') ? (
                <ProductGlyph value={toast.emoji} size={22} />
              ) : (
                <span className="text-[15px] leading-none shrink-0">{toast.emoji}</span>
              ))}
            <span className="flex-1 leading-snug">{toast.text}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  dismissToast(toast.id);
                }}
                className={`px-3 py-1 rounded-full text-[11.5px] font-extrabold shrink-0 nexo-tactile ${
                  toast.tone === 'success' || toast.tone === 'accent'
                    ? 'bg-white/22 hover:bg-white/30 text-current'
                    : 'bg-terracotta-soft dark:bg-terracotta/25 text-terracotta dark:text-terracotta-light'
                }`}
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Cerrar aviso"
              className="opacity-70 hover:opacity-100 p-0.5 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
