import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import {
  BYOK_DAILY_LIMIT,
  LIMITED_DAILY_LIMIT,
  cleanApiKey,
  getAiQuotaStatus,
  loadAiConfig,
  saveAiConfig,
  testAiConnection,
  type AiConfig,
  type AiMode,
  type AiProvider,
} from '../../services/aiAssistant';

export function AiSettingsCard() {
  const { locale, pushToast } = useNexo();
  const isEn = locale === 'en';

  const [config, setConfig] = useState<AiConfig>(() => loadAiConfig());
  const [keyDraft, setKeyDraft] = useState<string>(() => loadAiConfig().apiKey);
  const [showKey, setShowKey] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const quota = getAiQuotaStatus(config.mode);

  const updateMode = (mode: AiMode) => {
    const next = saveAiConfig({ mode });
    setConfig(next);
    setTestResult(null);
  };

  const updateProvider = (provider: AiProvider) => {
    const next = saveAiConfig({ provider });
    setConfig(next);
    setTestResult(null);
  };

  const handleSaveKey = () => {
    const trimmed = cleanApiKey(keyDraft);
    setKeyDraft(trimmed);
    const next = saveAiConfig({
      apiKey: trimmed,
      mode: trimmed ? 'byok' : config.mode,
    });
    setConfig(next);
    setTestResult(null);
    pushToast(
      trimmed
        ? isEn
          ? 'API key saved locally on this device'
          : 'Clave guardada solo en este móvil'
        : isEn
        ? 'API key cleared'
        : 'Clave borrada',
      { emoji: trimmed ? '🔑' : '🧹', tone: trimmed ? 'success' : 'neutral' }
    );
  };

  const handleClearKey = () => {
    setKeyDraft('');
    const next = saveAiConfig({ apiKey: '', mode: 'limited' });
    setConfig(next);
    setTestResult(null);
    pushToast(isEn ? 'API key deleted' : 'Clave eliminada de este dispositivo', {
      emoji: '🗑️',
      tone: 'neutral',
    });
  };

  const handleTest = async () => {
    const cleaned = cleanApiKey(keyDraft);
    setKeyDraft(cleaned);
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testAiConnection(config.provider, cleaned);
      setTestResult(result);
      if (result.ok && cleaned) {
        const next = saveAiConfig({ apiKey: cleaned, mode: 'byok' });
        setConfig(next);
        pushToast(
          isEn ? 'Key verified & saved!' : '¡Clave verificada y guardada!',
          { emoji: '✅', tone: 'success' }
        );
      }
    } finally {
      setTesting(false);
    }
  };

  const modeOptions: Array<{ id: AiMode; title: string; subtitle: string; badge?: string }> = [
    {
      id: 'byok',
      title: isEn ? 'Your own API key' : 'Tu propia clave API',
      subtitle: isEn
        ? `Free tier · up to ${BYOK_DAILY_LIMIT}/day · stays only on this device`
        : `Plan gratis · hasta ${BYOK_DAILY_LIMIT}/día · guardada solo en este móvil`,
      badge: isEn ? 'Recommended' : 'Recomendado',
    },
    {
      id: 'limited',
      title: isEn ? 'Limited mode' : 'Versión limitada',
      subtitle: isEn
        ? `No key needed · ${LIMITED_DAILY_LIMIT} smart local checks/day`
        : `Sin clave · ${LIMITED_DAILY_LIMIT} consultas locales/día`,
    },
    {
      id: 'off',
      title: isEn ? 'Off' : 'Desactivada',
      subtitle: isEn
        ? 'Only deterministic rules & charts'
        : 'Solo reglas locales y gráficos',
    },
  ];

  return (
    <section
      id="ai-settings-card"
      className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-2xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-ink dark:text-[#F4EFEA]">
              {isEn ? 'Smart AI Assistant' : 'IA Inteligente (Opcional)'}
            </p>
            <p className="text-[11px] text-ink-soft dark:text-[#A89F95] leading-snug">
              {isEn
                ? 'BYOK recommended · day-1 daily limits active'
                : 'Mejor con tu propia clave gratis · límites desde el día 1'}
            </p>
          </div>
        </div>
        {config.mode !== 'off' && (
          <span className="px-2.5 py-1 rounded-full bg-cream dark:bg-night-elevated border border-line/70 dark:border-night-line text-[10.5px] font-extrabold text-ink dark:text-night-ink tabular-nums shrink-0">
            {quota.used}/{quota.limit} {isEn ? 'today' : 'hoy'}
          </span>
        )}
      </div>

      {/* Mode selector */}
      <div className="space-y-1.5">
        {modeOptions.map((opt) => {
          const active = config.mode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => updateMode(opt.id)}
              className={`w-full text-left rounded-2xl px-3 py-2.5 border transition-colors nexo-tactile ${
                active
                  ? 'bg-terracotta-soft/75 dark:bg-terracotta/15 border-terracotta text-ink dark:text-[#F4EFEA]'
                  : 'bg-cream/65 dark:bg-night-elevated/65 border-line/70 dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-bold text-ink dark:text-[#F4EFEA]">
                  {opt.title}
                </span>
                {opt.badge && (
                  <span className="px-2 py-0.5 rounded-full bg-sage text-white text-[9.5px] font-extrabold">
                    {opt.badge}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-ink-soft dark:text-[#A89F95] mt-0.5">
                {opt.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* BYOK configuration */}
      {config.mode === 'byok' && (
        <div className="rounded-2xl bg-cream/75 dark:bg-night-elevated/75 border border-line/60 dark:border-night-line p-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'gemini', label: 'Google Gemini', hint: isEn ? 'Recommended' : 'Recomendado' },
                { id: 'groq', label: 'Groq (Llama 3.3)', hint: isEn ? 'Ultra fast' : 'Muy rápido' },
              ] as const
            ).map((p) => {
              const active = config.provider === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateProvider(p.id)}
                  className={`rounded-xl px-2.5 py-2 border text-left nexo-tactile ${
                    active
                      ? 'bg-white dark:bg-night-surface border-terracotta text-ink dark:text-[#F4EFEA]'
                      : 'bg-transparent border-line/70 dark:border-night-line text-ink-soft dark:text-night-muted'
                  }`}
                >
                  <span className="block text-[12px] font-bold">{p.label}</span>
                  <span className="block text-[10px] text-ink-soft dark:text-[#A89F95]">{p.hint}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-ink-soft dark:text-[#B6ACA2]">
              {isEn ? 'Personal API key (never uploaded to Supabase)' : 'Tu clave API (nunca se sube a Supabase)'}
            </label>
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <KeyRound className="w-3.5 h-3.5 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="ai-api-key-input"
                  type={showKey ? 'text' : 'password'}
                  value={keyDraft}
                  onChange={(e) => {
                    setKeyDraft(e.target.value);
                    setTestResult(null);
                  }}
                  placeholder={config.provider === 'gemini' ? 'AIza...' : 'gsk_...'}
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full h-10 pl-8 pr-9 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  aria-label={showKey ? (isEn ? 'Hide key' : 'Ocultar clave') : (isEn ? 'Show key' : 'Ver clave')}
                  className="p-1.5 text-ink-soft absolute right-1.5 top-1/2 -translate-y-1/2"
                >
                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveKey}
              className="flex-1 min-w-[100px] h-9 rounded-xl bg-terracotta text-white text-[12px] font-bold nexo-tactile"
            >
              {isEn ? 'Save key' : 'Guardar'}
            </button>
            <button
              type="button"
              disabled={testing || !keyDraft.trim()}
              onClick={() => void handleTest()}
              className="flex-1 min-w-[100px] h-9 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] font-bold text-ink dark:text-[#F4EFEA] disabled:opacity-50 nexo-tactile"
            >
              {testing ? (isEn ? 'Testing...' : 'Probando...') : (isEn ? 'Test key' : 'Probar clave')}
            </button>
            {(config.apiKey || keyDraft) && (
              <button
                type="button"
                onClick={handleClearKey}
                aria-label={isEn ? 'Delete key' : 'Borrar clave'}
                className="h-9 px-3 rounded-xl bg-rose-soft/80 dark:bg-rose/20 text-rose text-[12px] font-bold flex items-center gap-1 nexo-tactile"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {isEn ? 'Clear' : 'Borrar'}
              </button>
            )}
          </div>

          {testResult && (
            <p
              className={`text-[11.5px] font-semibold flex items-center gap-1.5 ${
                testResult.ok ? 'text-sage dark:text-sage-light' : 'text-rose dark:text-rose-light'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{testResult.message}</span>
            </p>
          )}
        </div>
      )}

      {/* Step-by-step collapsible guide */}
      <button
        type="button"
        onClick={() => setGuideOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-cream/65 dark:bg-night-elevated/65 text-[12px] font-bold text-ink dark:text-[#F4EFEA]"
      >
        <span>
          {isEn
            ? 'How to get a free API key (1 minute)'
            : 'Paso a paso para conseguir tu clave gratis (1 minuto)'}
        </span>
        {guideOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
      </button>

      {guideOpen && (
        <div className="rounded-2xl bg-cream/55 dark:bg-night-elevated/55 border border-line/60 dark:border-night-line p-3 space-y-2.5 text-[11.5px] text-ink/90 dark:text-[#DFD6CC] leading-relaxed">
          <div className="space-y-1">
            <p className="font-extrabold text-ink dark:text-[#F4EFEA] flex items-center gap-1.5">
              1. Google Gemini (AI Studio · Recomendado)
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-terracotta inline-flex items-center gap-0.5 underline"
              >
                Abrir <ExternalLink className="w-3 h-3" />
              </a>
            </p>
            <ol className="list-decimal pl-4 space-y-0.5 text-ink-soft dark:text-[#B6ACA2]">
              <li>Entra con tu cuenta de Google en <strong>aistudio.google.com/apikey</strong>.</li>
              <li>Pulsa <strong>Create API key</strong> (sin meter tarjeta de crédito).</li>
              <li>Copia la clave que empieza por <code>AIza...</code> o <code>AQ....</code> y pégala arriba.</li>
              <li>Pulsa <strong>Guardar</strong> y luego <strong>Probar clave</strong>.</li>
            </ol>
          </div>
          <div className="space-y-1 pt-1.5 border-t border-line/60 dark:border-night-line">
            <p className="font-extrabold text-ink dark:text-[#F4EFEA] flex items-center gap-1.5">
              2. Groq (Alternativa rápida gratis)
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-terracotta inline-flex items-center gap-0.5 underline"
              >
                Abrir <ExternalLink className="w-3 h-3" />
              </a>
            </p>
            <ol className="list-decimal pl-4 space-y-0.5 text-ink-soft dark:text-[#B6ACA2]">
              <li>Regístrate gratis en <strong>console.groq.com/keys</strong>.</li>
              <li>Pulsa <strong>Create API Key</strong>, copia la clave <code>gsk_...</code> y pégala arriba.</li>
            </ol>
          </div>
          <p className="text-[10.5px] text-[#7A4D09] dark:text-[#F2C97D] leading-snug">
            {isEn
              ? 'Note: Gemini Pro (web subscription) is separate from Google AI Studio API keys (aistudio.google.com/apikey). Leave HTTP referrer restrictions set to "None" so the APK can call it. Nexo only sends anonymous totals and ratios.'
              : 'Importante: la suscripción Gemini Pro no incluye una clave automática; créala gratis en aistudio.google.com/apikey. Si le pusiste restricción de dominio web (HTTP referrer), déjala en «Ninguna» para que funcione en el APK. Nexo solo envía totales anónimos.'}
          </p>
        </div>
      )}

      {/* Privacy shield badge */}
      <div className="rounded-2xl bg-sage-soft/60 dark:bg-sage/15 border border-sage/30 px-3 py-2 flex items-start gap-2 text-[11px] text-ink/90 dark:text-[#DFD6CC] leading-snug">
        <ShieldCheck className="w-4 h-4 text-sage dark:text-sage-light shrink-0 mt-0.5" />
        <span>
          {isEn
            ? 'Only anonymous totals & category ratios leave your phone. IBANs, cards, accounts, IDs, phones, and names are blocked automatically.'
            : 'Solo se envían totales y porcentajes anónimos. Nexo bloquea automáticamente IBAN, tarjetas, cuentas, DNI, teléfonos y nombres antes de salir del móvil.'}
        </span>
      </div>
    </section>
  );
}
