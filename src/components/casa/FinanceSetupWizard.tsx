import { useState } from 'react';
import { Check, CreditCard, ShieldCheck, Sparkles, UserRound, Wallet } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { FinanceMode } from '../../types/nexo';
import { getShortName } from '../../utils/names';
import { Modal } from '../ui/Modal';

interface FinanceSetupWizardProps {
  open: boolean;
  onClose: () => void;
}

export function FinanceSetupWizard({ open, onClose }: FinanceSetupWizardProps) {
  const { locale, state, updateFinancePrefs, pushToast } = useNexo();
  const isEn = locale === 'en';
  const fin = state.settings.finance;
  const joint = fin.jointAccount;

  const [mode, setMode] = useState<FinanceMode>(fin.financeMode ?? 'joint_and_personal');
  const [fundName, setFundName] = useState(joint.name);
  const [targetA, setTargetA] = useState(String(joint.monthlyTargetByUser.A));
  const [targetB, setTargetB] = useState(String(joint.monthlyTargetByUser.B));
  const [dayA, setDayA] = useState(String(joint.monthlyTargetDayByUser?.A ?? 1));
  const [dayB, setDayB] = useState(String(joint.monthlyTargetDayByUser?.B ?? 1));

  const nameA = getShortName(state.users.A.name);
  const nameB = getShortName(state.users.B.name);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parseAmt = (v: string, fallback: number) => {
      const n = Number(v.trim().replace(',', '.'));
      return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : fallback;
    };
    const parseDay = (v: string) => {
      const n = Math.round(Number(v));
      return Number.isFinite(n) && n >= 1 && n <= 31 ? n : 1;
    };

    updateFinancePrefs({
      financeMode: mode,
      setupCompleted: true,
      jointAccount: {
        ...joint,
        name: fundName.trim() || joint.name,
        monthlyTargetByUser: {
          A: parseAmt(targetA, joint.monthlyTargetByUser.A),
          B: parseAmt(targetB, joint.monthlyTargetByUser.B),
        },
        monthlyTargetDayByUser: {
          A: parseDay(dayA),
          B: parseDay(dayB),
        },
      },
    });
    pushToast(isEn ? 'Finance setup saved' : 'Configuración de economía guardada', {
      emoji: '✨',
      tone: 'success',
    });
    onClose();
  };

  const handleSkip = () => {
    updateFinancePrefs({ setupCompleted: true });
    onClose();
  };

  const modeOptions: { id: FinanceMode; title: string; sub: string; icon: typeof CreditCard }[] = [
    {
      id: 'joint_and_personal',
      title: isEn ? 'Joint account + personal' : 'Cuenta conjunta + cuentas personales',
      sub: isEn
        ? 'Shared pool (e.g. Revolut) plus private personal tracking.'
        : 'Fondo común (ej. Revolut) + seguimiento personal privado.',
      icon: CreditCard,
    },
    {
      id: 'personal_only',
      title: isEn ? 'Personal accounts only' : 'Solo cuentas personales',
      sub: isEn
        ? 'Split shared household expenses without a joint pool.'
        : 'Reparte gastos de la casa 50/50 o % sin cascada conjunta.',
      icon: Wallet,
    },
    {
      id: 'simple_personal',
      title: isEn ? 'Simple personal tracking' : 'Solo seguimiento personal',
      sub: isEn
        ? 'Private wallet & reports without settlement.'
        : 'Solo "Mi bolsillo" e informes privados, sin liquidaciones.',
      icon: UserRound,
    },
  ];

  return (
    <Modal
      open={open}
      onClose={handleSkip}
      title={isEn ? 'How do you organize your money?' : '¿Cómo organizáis vuestro dinero?'}
      subtitle={
        isEn
          ? 'Customize Economy in 30 seconds. Editable anytime.'
          : 'Adapta Economía a vuestro ritmo. Puedes cambiarlo cuando quieras.'
      }
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-2">
          {modeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`w-full text-left rounded-2xl border p-3 flex items-start gap-3 transition-colors nexo-tactile ${
                  active
                    ? 'bg-terracotta-soft/80 dark:bg-terracotta/20 border-terracotta'
                    : 'bg-white dark:bg-night-elevated border-line dark:border-night-line'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-terracotta text-white'
                      : 'bg-cream-deep dark:bg-night-surface text-ink-soft'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-bold text-ink dark:text-night-ink">
                    {opt.title}
                  </span>
                  <span className="block text-[11.5px] text-ink-soft dark:text-night-muted mt-0.5 leading-snug">
                    {opt.sub}
                  </span>
                </span>
                {active && <Check className="w-4 h-4 text-terracotta shrink-0 mt-1" />}
              </button>
            );
          })}
        </div>

        {mode === 'joint_and_personal' && (
          <div className="rounded-2xl bg-cream/75 dark:bg-night-elevated/70 border border-line/80 dark:border-night-line p-3 space-y-2.5">
            <label className="block">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Joint account name' : 'Nombre del fondo común'}
              </span>
              <input
                type="text"
                value={fundName}
                onChange={(e) => setFundName(e.target.value)}
                placeholder="Fondo común Revolut"
                className="mt-1 w-full h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-night-ink"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-ink dark:text-night-ink">{nameA}</p>
                <input
                  type="text"
                  inputMode="decimal"
                  value={targetA}
                  onChange={(e) => setTargetA(e.target.value)}
                  placeholder="950"
                  aria-label={`${nameA} aporte mensual`}
                  className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] tabular-nums"
                />
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={dayA}
                  onChange={(e) => setDayA(e.target.value)}
                  aria-label={`${nameA} día habitual`}
                  placeholder="Día 1"
                  className="w-full h-8 px-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[11.5px] tabular-nums"
                />
                <p className="text-[10px] text-ink-soft">
                  {isEn ? 'Usual day (1–31)' : 'Día habitual (1–31)'}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-ink dark:text-night-ink">{nameB}</p>
                <input
                  type="text"
                  inputMode="decimal"
                  value={targetB}
                  onChange={(e) => setTargetB(e.target.value)}
                  placeholder="950"
                  aria-label={`${nameB} aporte mensual`}
                  className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] tabular-nums"
                />
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={dayB}
                  onChange={(e) => setDayB(e.target.value)}
                  aria-label={`${nameB} día habitual`}
                  placeholder="Día 1"
                  className="w-full h-8 px-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[11.5px] tabular-nums"
                />
                <p className="text-[10px] text-ink-soft">
                  {isEn ? 'Usual day (1–31)' : 'Día habitual (1–31)'}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="rounded-2xl bg-sage-soft/75 dark:bg-sage/15 border border-sage/25 p-2.5 flex items-start gap-2 text-[11.5px] text-ink dark:text-night-ink">
          <ShieldCheck className="w-4 h-4 text-sage dark:text-sage-light shrink-0 mt-0.5" />
          <p className="leading-snug">
            {isEn
              ? 'Personal expenses are strictly private (only visible to their owner, enforced by Supabase RLS).'
              : 'Los gastos marcados como personales son estrictamente privados: la otra persona no puede verlos.'}
          </p>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleSkip}
            className="h-11 px-4 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-night-muted font-bold text-[12.5px]"
          >
            {isEn ? 'Skip for now' : 'Saltar'}
          </button>
          <button
            id="finance-setup-save-btn"
            type="submit"
            className="flex-1 h-11 rounded-2xl bg-terracotta text-white font-bold text-[13px] flex items-center justify-center gap-1.5 nexo-tactile"
          >
            <Sparkles className="w-4 h-4" />
            {isEn ? 'Save setup' : 'Guardar configuración'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
