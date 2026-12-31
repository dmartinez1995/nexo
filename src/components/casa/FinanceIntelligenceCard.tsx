import { useMemo, useState } from 'react';
import { BookOpen, Copy, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import {
  getAiQuotaStatus,
  loadAiConfig,
  runSafeAiAnalysis,
  saveAiConfig,
  type AiAnalysisResult,
} from '../../services/aiAssistant';
import type { ReportScopeFilter } from '../../utils/finance';
import { EXPENSE_CATEGORY_META } from '../../utils/finance';
import { analyzeFinanceIntelligence } from '../../utils/financeIntelligence';
import { Modal } from '../ui/Modal';

interface FinanceIntelligenceCardProps {
  fmt: (val: number) => string;
  scope: ReportScopeFilter;
}

export function FinanceIntelligenceCard({ fmt, scope }: FinanceIntelligenceCardProps) {
  const { locale, state, updateFinancePrefs, updateExpense, pushToast } = useNexo();
  const isEn = locale === 'en';
  const fin = state.settings.finance;
  const discreet = Boolean(fin.discreetMode);
  const rules = useMemo(() => fin.merchantRules ?? [], [fin.merchantRules]);

  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [aiConfig, setAiConfig] = useState(() => loadAiConfig());
  const [aiQuota, setAiQuota] = useState(() => getAiQuotaStatus(loadAiConfig().mode));
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiAnalysisResult | null>(null);
  const [confirmAiOpen, setConfirmAiOpen] = useState(false);

  const report = useMemo(
    () =>
      analyzeFinanceIntelligence(
        state.expenses,
        state.loans,
        state.activeUserId,
        scope,
        locale,
        fmt
      ),
    [fmt, locale, scope, state.activeUserId, state.expenses, state.loans]
  );

  const scoreTone =
    report.healthScore >= 80
      ? 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light border-sage/35'
      : report.healthScore >= 60
      ? 'bg-amber-soft dark:bg-amber/20 text-[#7A4D09] dark:text-[#F2C97D] border-amber/35'
      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300/60';

  const handleCopyBrief = async () => {
    if (!report.anonymizedBriefText) {
      pushToast(
        isEn ? 'Privacy check blocked brief copy' : 'La revisión anti-fugas bloqueó la copia',
        { emoji: '🛡️' }
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(report.anonymizedBriefText);
      pushToast(
        isEn
          ? 'Anonymous summary copied (0 personal data)'
          : 'Resumen anónimo copiado (0 datos personales)',
        { emoji: '📋', tone: 'success' }
      );
    } catch {
      pushToast(isEn ? 'Could not access clipboard' : 'No se pudo copiar al portapapeles', {
        emoji: '⚠️',
      });
    }
  };

  const executeAiAnalysis = async () => {
    const freshConfig = loadAiConfig();
    setAiConfig(freshConfig);
    setAiLoading(true);
    try {
      const extraPrivateTerms = [state.users.A.name, state.users.B.name].filter(Boolean);
      const res = await runSafeAiAnalysis({
        prompt: report.anonymizedBriefText,
        extraPrivateTerms,
        locale,
        config: freshConfig,
      });
      setAiQuota(res.quota);
      setAiResult(res);
      if (!res.ok && res.error) {
        pushToast(res.error, { emoji: '⚠️', tone: 'neutral' });
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleAskAi = () => {
    const freshConfig = loadAiConfig();
    setAiConfig(freshConfig);
    setAiQuota(getAiQuotaStatus(freshConfig.mode));
    if (freshConfig.mode === 'off') {
      pushToast(
        isEn
          ? 'Enable AI in Nosotros → Settings first'
          : 'Activa la IA en Nosotros → Ajustes',
        { emoji: 'ℹ️', tone: 'neutral' }
      );
      return;
    }
    if (!report.anonymizedBriefText) {
      pushToast(
        isEn ? 'Privacy shield blocked request' : 'El escudo anti-fugas bloqueó el envío',
        { emoji: '🛡️' }
      );
      return;
    }
    if (!freshConfig.acceptedPrivacyNotice) {
      setConfirmAiOpen(true);
      return;
    }
    void executeAiAnalysis();
  };

  const handleAcceptPrivacyAndRun = () => {
    const next = saveAiConfig({ acceptedPrivacyNotice: true });
    setAiConfig(next);
    setConfirmAiOpen(false);
    void executeAiAnalysis();
  };

  const handleDeleteRule = (pattern: string) => {
    const next = rules.filter((r) => r.pattern !== pattern);
    updateFinancePrefs({ merchantRules: next });
    pushToast(isEn ? 'Rule removed' : 'Regla eliminada', { tone: 'neutral' });
  };

  const handleApplyRulesRetroactively = () => {
    if (rules.length === 0) return;
    let updated = 0;
    for (const exp of state.expenses) {
      if (exp.isSettlement) continue;
      if (exp.isPrivate && (exp.ownerUserId ?? exp.paidBy) !== state.activeUserId) continue;
      const haystack = `${exp.title} ${exp.merchant ?? ''}`.toLowerCase();
      const matched = rules.find((r) => r.pattern && haystack.includes(r.pattern.toLowerCase()));
      if (!matched) continue;
      const needsUpdate =
        exp.category !== matched.category ||
        (matched.subcategory && exp.subcategory !== matched.subcategory) ||
        (typeof matched.isCostco === 'boolean' && Boolean(exp.isCostco) !== matched.isCostco);
      if (needsUpdate) {
        updateExpense(exp.id, {
          category: matched.category,
          ...(matched.subcategory ? { subcategory: matched.subcategory } : {}),
          ...(typeof matched.isCostco === 'boolean' ? { isCostco: matched.isCostco } : {}),
        });
        updated++;
      }
    }
    pushToast(
      isEn
        ? `Updated ${updated} existing expense(s)`
        : `${updated} gasto(s) reclasificado(s) con tus reglas`,
      { emoji: '✨', tone: updated > 0 ? 'success' : 'neutral' }
    );
  };

  const sourceLabel =
    aiResult?.source === 'gemini'
      ? 'Google Gemini (BYOK)'
      : aiResult?.source === 'groq'
      ? 'Groq Llama (BYOK)'
      : aiResult?.source === 'proxy'
      ? 'Nexo IA'
      : isEn
      ? 'Limited local mode'
      : 'Modo limitado local';

  return (
    <section
      id="finance-intelligence-card"
      className="rounded-[28px] nexo-glass-card border border-terracotta/25 dark:border-terracotta/20 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-[14px] font-extrabold text-ink dark:text-night-ink flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-terracotta" />
            {isEn ? 'Nexo Smart Coach' : 'Nexo Inteligente'}
          </h4>
          <p className="text-[11px] text-ink-soft dark:text-night-muted">
            {isEn
              ? '100% local analysis · private & instant'
              : 'Análisis 100 % local · privado e instantáneo'}
          </p>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border tabular-nums ${scoreTone}`}>
          {report.healthScore}/100 · {report.healthLabel}
        </span>
      </div>

      {/* Forecast strip */}
      <div className="grid grid-cols-2 gap-2 text-[11.5px]">
        <div className="rounded-2xl bg-cream/75 dark:bg-night-elevated/75 px-3 py-2">
          <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
            {isEn ? 'Projected month close' : 'Previsión cierre de mes'}
          </p>
          <p className="text-[15px] font-extrabold text-ink dark:text-night-ink tabular-nums">
            {discreet ? '••••' : fmt(report.projectedMonthEnd)}
          </p>
        </div>
        <div className="rounded-2xl bg-cream/75 dark:bg-night-elevated/75 px-3 py-2">
          <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
            {isEn ? '3-month average' : 'Media últimos 3 meses'}
          </p>
          <p className="text-[15px] font-extrabold text-ink dark:text-night-ink tabular-nums">
            {discreet ? '••••' : fmt(report.monthlyAvg3m)}
          </p>
        </div>
      </div>

      {/* Coach insights */}
      <div className="space-y-2">
        {report.insights.map((ins) => {
          const cardTone =
            ins.severity === 'high'
              ? 'bg-rose-50/80 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/50'
              : ins.severity === 'medium'
              ? 'bg-amber-soft/60 dark:bg-amber/15 border-amber/30'
              : 'bg-sage-soft/55 dark:bg-sage/15 border-sage/30';
          return (
            <div key={ins.id} className={`rounded-2xl border px-3 py-2.5 space-y-0.5 ${cardTone}`}>
              <p className="text-[12px] font-extrabold text-ink dark:text-night-ink">
                {ins.emoji} {ins.title}
              </p>
              <p className="text-[11px] text-ink-soft dark:text-night-muted leading-snug">
                {ins.body}
              </p>
            </div>
          );
        })}
      </div>

      {/* AI Analysis result */}
      {aiResult?.ok && aiResult.answer && (
        <div className="rounded-2xl bg-white/85 dark:bg-night-surface/90 border border-terracotta/30 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-terracotta dark:text-terracotta-light">
              <Sparkles className="w-3.5 h-3.5" />
              {sourceLabel}
            </span>
            <button
              type="button"
              onClick={() => setAiResult(null)}
              aria-label={isEn ? 'Close AI answer' : 'Cerrar respuesta IA'}
              className="p-1 rounded-full text-ink-soft hover:text-ink dark:hover:text-night-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11.5px] text-ink dark:text-[#E7E0D8] whitespace-pre-line leading-relaxed">
            {aiResult.answer}
          </p>
          {aiResult.hintByok && (
            <p className="text-[10.5px] text-ink-soft dark:text-night-muted pt-1 border-t border-line/60 dark:border-night-line">
              {isEn
                ? 'Tip: configure your own free Gemini/Groq key in Nosotros → Settings → AI for deeper tips.'
                : 'Consejo: añade tu propia clave gratuita de Gemini o Groq en Nosotros → Ajustes → IA para respuestas generativas completas.'}
            </p>
          )}
        </div>
      )}

      {/* Actions: Rules Manager + Ask AI + Copy Brief */}
      <div className="flex flex-wrap gap-2 pt-0.5">
        <button
          id="ask-nexo-ai-btn"
          type="button"
          disabled={aiLoading}
          onClick={handleAskAi}
          className="h-8 px-3 rounded-full bg-terracotta text-white text-[11.5px] font-bold flex items-center gap-1.5 disabled:opacity-60 nexo-tactile"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {aiLoading
              ? isEn
                ? 'Analyzing...'
                : 'Analizando...'
              : isEn
              ? `Analyze with AI (${aiQuota.remaining}/${aiQuota.limit})`
              : `Analizar con IA (${aiQuota.remaining}/${aiQuota.limit})`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setRulesModalOpen(true)}
          className="h-8 px-3 rounded-full nexo-glass-chip text-[11.5px] font-bold text-ink dark:text-night-ink flex items-center gap-1.5 nexo-tactile"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>
            {isEn ? `Learned rules (${rules.length})` : `Reglas (${rules.length})`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => void handleCopyBrief()}
          className="h-8 px-3 rounded-full bg-ink dark:bg-night-ink text-cream dark:text-night text-[11.5px] font-bold flex items-center gap-1.5 nexo-tactile"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>
            {isEn ? 'Copy anonymous brief' : 'Copiar resumen anónimo'}
          </span>
        </button>
      </div>

      {/* First-use AI privacy confirmation modal */}
      <Modal
        open={confirmAiOpen}
        onClose={() => setConfirmAiOpen(false)}
        title={isEn ? 'Privacy check before AI analysis' : 'Revisión de privacidad antes de usar IA'}
        subtitle={
          isEn
            ? 'This is the exact anonymous summary Nexo sends — zero personal data.'
            : 'Este es exactamente el resumen anónimo que se enviará — cero datos personales.'
        }
      >
        <div className="space-y-3">
          <div className="rounded-2xl bg-sage-soft/60 dark:bg-sage/15 border border-sage/30 px-3 py-2 flex items-start gap-2 text-[11px] text-ink/90 dark:text-[#DFD6CC]">
            <ShieldCheck className="w-4 h-4 text-sage shrink-0 mt-0.5" />
            <span>
              {aiConfig.mode === 'byok'
                ? isEn
                  ? `Will be sent only to your selected provider (${aiConfig.provider}) using your own API key.`
                  : `Solo se enviará a tu proveedor (${aiConfig.provider}) con tu propia clave API.`
                : isEn
                ? 'Running in limited mode (8/day). Configure your own free key in Nosotros → Settings → AI anytime.'
                : 'Se ejecutará en modo limitado (8/día). Puedes añadir tu propia clave gratis en Nosotros → Ajustes → IA cuando quieras.'}
            </span>
          </div>
          <pre className="rounded-2xl bg-cream dark:bg-night-elevated border border-line/70 dark:border-night-line p-3 text-[11px] text-ink/90 dark:text-[#DFD6CC] whitespace-pre-wrap max-h-56 overflow-auto font-sans leading-snug">
            {report.anonymizedBriefText}
          </pre>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmAiOpen(false)}
              className="flex-1 h-10 rounded-full bg-cream-deep dark:bg-night-elevated text-ink dark:text-night-ink text-[12.5px] font-bold"
            >
              {isEn ? 'Cancel' : 'Cancelar'}
            </button>
            <button
              type="button"
              onClick={handleAcceptPrivacyAndRun}
              className="flex-1 h-10 rounded-full bg-terracotta text-white text-[12.5px] font-bold nexo-tactile"
            >
              {isEn ? 'Accept & analyze' : 'Aceptar y analizar'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Learned Merchant Rules Modal */}
      <Modal
        open={rulesModalOpen}
        onClose={() => setRulesModalOpen(false)}
        title={isEn ? 'Learned merchant rules' : 'Reglas aprendidas de comercios'}
        subtitle={
          isEn
            ? 'Created when you tap "Remember" during import.'
            : 'Se guardan cuando pulsas «Recordar» al importar extractos.'
        }
      >
        <div className="space-y-3">
          {rules.length === 0 ? (
            <p className="text-[12px] text-ink-soft dark:text-night-muted text-center py-6">
              {isEn
                ? 'No custom rules saved yet.'
                : 'Aún no tienes reglas personalizadas guardadas.'}
            </p>
          ) : (
            <>
              <div className="max-h-72 overflow-auto divide-y divide-line/60 dark:divide-night-line rounded-2xl border border-line/70 dark:border-night-line">
                {rules.map((r) => {
                  const cat = EXPENSE_CATEGORY_META[r.category];
                  return (
                    <div
                      key={r.pattern}
                      className="px-3 py-2.5 flex items-center justify-between gap-2 text-[12px]"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-ink dark:text-night-ink truncate">
                          {r.label || r.pattern}
                        </p>
                        <p className="text-[10.5px] text-ink-soft dark:text-night-muted">
                          {cat?.emoji} {cat?.label ?? r.category}
                          {r.isCostco ? ' · 📦 Costco' : ''}
                          {r.scope === 'personal' ? ' · 🔒 Personal' : ' · 🏠 Hogar'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteRule(r.pattern)}
                        aria-label={isEn ? 'Delete rule' : 'Eliminar regla'}
                        className="p-1.5 rounded-full text-ink-soft hover:text-rose-600 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleApplyRulesRetroactively}
                className="w-full h-10 rounded-full bg-sage text-white text-[12px] font-bold flex items-center justify-center gap-1.5 nexo-tactile"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isEn
                  ? 'Apply rules to existing expenses'
                  : 'Aplicar reglas al histórico ya guardado'}
              </button>
            </>
          )}
        </div>
      </Modal>
    </section>
  );
}
