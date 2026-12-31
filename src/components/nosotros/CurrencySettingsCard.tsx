import { useState } from 'react';
import { Check, Coins } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { CURRENCY_PRESETS, formatMoney } from '../../utils/finance';

interface CurrencySettingsCardProps {
  compact?: boolean;
}

export function CurrencySettingsCard({ compact = false }: CurrencySettingsCardProps) {
  const { locale, state, updateCurrency } = useNexo();
  const isEn = locale === 'en';
  const current = state.settings.currency;

  const [customOpen, setCustomOpen] = useState(false);
  const [customCode, setCustomCode] = useState(current.code);
  const [customSymbol, setCustomSymbol] = useState(current.symbol);
  const [customPos, setCustomPos] = useState<'before' | 'after'>(current.position);

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSymbol.trim() && !customCode.trim()) return;
    updateCurrency({
      code: (customCode.trim() || customSymbol.trim()).toUpperCase().slice(0, 6),
      symbol: (customSymbol.trim() || customCode.trim()).slice(0, 6),
      position: customPos,
    });
    setCustomOpen(false);
  };

  if (compact) {
    return (
      <div id="currency-settings-card" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-ink-soft dark:text-[#A89F95] flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-amber" />
            {isEn ? 'Currency' : 'Moneda'}
          </span>
          <span className="text-[10.5px] font-bold text-ink dark:text-[#F4EFEA] tabular-nums">
            {formatMoney(42.5, current)}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CURRENCY_PRESETS.map((preset) => {
            const active = current.code === preset.code && current.symbol === preset.symbol;
            return (
              <button
                key={preset.code}
                id={`currency-btn-${preset.code}`}
                type="button"
                onClick={() =>
                  updateCurrency({
                    code: preset.code,
                    symbol: preset.symbol,
                    position: preset.position,
                  })
                }
                className={`h-8 px-2.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 transition-colors nexo-tactile ${
                  active
                    ? 'bg-amber-soft dark:bg-amber/25 border-amber text-[#7C4E07] dark:text-[#F9D99B]'
                    : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
                }`}
              >
                <span>{preset.flag}</span>
                <span>{preset.code}</span>
                <span className="opacity-75">({preset.symbol})</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setCustomCode(current.code);
              setCustomSymbol(current.symbol);
              setCustomPos(current.position);
              setCustomOpen((v) => !v);
            }}
            className="h-8 px-2.5 rounded-full border border-dashed border-terracotta/45 text-[11px] font-bold text-terracotta"
          >
            {isEn ? 'Other' : 'Otra'}
          </button>
        </div>

        {customOpen && (
          <form
            onSubmit={handleSaveCustom}
            className="rounded-2xl bg-cream dark:bg-night-elevated p-2.5 space-y-2"
          >
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                maxLength={6}
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                placeholder="Código (BRL)"
                className="h-8 px-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] font-bold uppercase text-ink dark:text-[#F4EFEA]"
              />
              <input
                type="text"
                maxLength={6}
                value={customSymbol}
                onChange={(e) => setCustomSymbol(e.target.value)}
                placeholder="Símbolo (R$)"
                className="h-8 px-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] font-bold text-ink dark:text-[#F4EFEA]"
              />
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setCustomPos('before')}
                className={`flex-1 h-7 rounded-lg text-[11px] font-bold border ${
                  customPos === 'before'
                    ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
                    : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                }`}
              >
                {customSymbol || '$'} 42,50
              </button>
              <button
                type="button"
                onClick={() => setCustomPos('after')}
                className={`flex-1 h-7 rounded-lg text-[11px] font-bold border ${
                  customPos === 'after'
                    ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
                    : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                }`}
              >
                42,50 {customSymbol || '€'}
              </button>
            </div>
            <button
              type="submit"
              className="w-full h-8 rounded-xl bg-terracotta text-white text-[12px] font-bold"
            >
              {isEn ? 'Apply currency' : 'Aplicar moneda'}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <section
      id="currency-settings-card"
      className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber" />
            {isEn ? 'Currency' : 'Moneda de la casa'}
          </h3>
          <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95] mt-0.5">
            {isEn ? 'Example:' : 'Vista previa:'}{' '}
            <strong className="text-ink dark:text-[#F4EFEA] tabular-nums">
              {formatMoney(42.5, current)}
            </strong>
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-amber-soft dark:bg-amber/20 text-[#9E6B18] dark:text-[#F2C97D] text-[11px] font-bold">
          {current.code} · {current.symbol}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {CURRENCY_PRESETS.map((preset) => {
          const active = current.code === preset.code && current.symbol === preset.symbol;
          return (
            <button
              key={preset.code}
              id={`currency-btn-${preset.code}`}
              type="button"
              onClick={() =>
                updateCurrency({
                  code: preset.code,
                  symbol: preset.symbol,
                  position: preset.position,
                })
              }
              className={`relative py-2 px-2 rounded-xl border text-center transition-all ${
                active
                  ? 'bg-amber-soft dark:bg-amber/25 border-amber text-[#7C4E07] dark:text-[#F9D99B]'
                  : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
              }`}
            >
              <span className="block text-[14px] leading-none">{preset.flag}</span>
              <span className="block text-[11.5px] font-extrabold mt-1 leading-none">
                {preset.code} ({preset.symbol})
              </span>
              {active && (
                <Check className="w-3 h-3 text-amber absolute top-1 right-1" strokeWidth={3} />
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          setCustomCode(current.code);
          setCustomSymbol(current.symbol);
          setCustomPos(current.position);
          setCustomOpen((v) => !v);
        }}
        className="text-[11.5px] font-bold text-terracotta hover:underline"
      >
        {isEn ? 'Use another custom currency' : 'Usar otra moneda personalizada'}
      </button>

      {customOpen && (
        <form
          onSubmit={handleSaveCustom}
          className="rounded-2xl bg-cream dark:bg-night-elevated p-3 space-y-2.5"
        >
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={6}
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="Código (ej: BRL)"
              className="h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] font-bold uppercase text-ink dark:text-[#F4EFEA]"
            />
            <input
              type="text"
              maxLength={6}
              value={customSymbol}
              onChange={(e) => setCustomSymbol(e.target.value)}
              placeholder="Símbolo (ej: R$)"
              className="h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] font-bold text-ink dark:text-[#F4EFEA]"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCustomPos('before')}
              className={`flex-1 h-8 rounded-lg text-[11.5px] font-bold border ${
                customPos === 'before'
                  ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
                  : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
              }`}
            >
              {customSymbol || '$'} 42,50
            </button>
            <button
              type="button"
              onClick={() => setCustomPos('after')}
              className={`flex-1 h-8 rounded-lg text-[11.5px] font-bold border ${
                customPos === 'after'
                  ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
                  : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
              }`}
            >
              42,50 {customSymbol || '€'}
            </button>
          </div>
          <button
            type="submit"
            className="w-full h-9 rounded-xl bg-terracotta text-white text-[12.5px] font-bold"
          >
            {isEn ? 'Apply currency' : 'Aplicar moneda'}
          </button>
        </form>
      )}
    </section>
  );
}
