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
            ? 'bg-sage text-white border-sage'
            : toast.tone === 'accent'
            ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
            : 'bg-white dark:bg-night-elevated text-ink dark:text-[#F4EFEA] border-line dark:border-night-line';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-nexo-pop flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border shadow-lg text-[13px] font-medium ${toneClass}`}
          >
            {toast.emoji &&
              (toast.emoji.startsWith('svg:') ? (
                <ProductGlyph value={toast.emoji} size={22} />
              ) : (
                <span className="text-[15px] leading-none shrink-0">{toast.emoji}</span>
              ))}
            <span className="flex-1 leading-snug">{toast.text}</span>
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
