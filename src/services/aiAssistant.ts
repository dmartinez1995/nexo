import type { Locale } from '../types/nexo';
import { formatLocalISO } from '../utils/dates';
import { auditFinancialTextsForPii, sanitizeFinanceText } from '../utils/privacySanitizer';

export type AiMode = 'byok' | 'limited' | 'off';
export type AiProvider = 'gemini' | 'groq';

export interface AiConfig {
  mode: AiMode;
  provider: AiProvider;
  apiKey: string;
  acceptedPrivacyNotice: boolean;
}

export interface AiUsageRecord {
  date: string;
  used: number;
}

export interface AiQuotaStatus {
  date: string;
  used: number;
  limit: number;
  remaining: number;
}

export interface SafePayloadResult {
  safe: boolean;
  text: string;
  redactedCount: number;
  blockedReason?: string;
}

export interface AiAnalysisResult {
  ok: boolean;
  answer?: string;
  source?: 'gemini' | 'groq' | 'proxy' | 'local_limited';
  quota: AiQuotaStatus;
  sanitizedText?: string;
  error?: string;
  hintByok?: boolean;
}

export const AI_CONFIG_KEY = 'nexo_ai_config_v1';
export const AI_USAGE_KEY = 'nexo_ai_usage_v1';
export const BYOK_DAILY_LIMIT = 40;
export const LIMITED_DAILY_LIMIT = 8;

const DEFAULT_CONFIG: AiConfig = {
  mode: 'limited',
  provider: 'gemini',
  apiKey: '',
  acceptedPrivacyNotice: false,
};

function todayKey(now: Date = new Date()): string {
  return formatLocalISO(now);
}

export function getAiDailyLimit(mode: AiMode): number {
  if (mode === 'byok') return BYOK_DAILY_LIMIT;
  if (mode === 'limited') return LIMITED_DAILY_LIMIT;
  return 0;
}

export function loadAiConfig(): AiConfig {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_CONFIG };
    const raw = window.localStorage.getItem(AI_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    const mode: AiMode =
      parsed.mode === 'byok' || parsed.mode === 'limited' || parsed.mode === 'off'
        ? parsed.mode
        : 'limited';
    const provider: AiProvider =
      parsed.provider === 'groq' || parsed.provider === 'gemini' ? parsed.provider : 'gemini';
    return {
      mode,
      provider,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      acceptedPrivacyNotice: Boolean(parsed.acceptedPrivacyNotice),
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveAiConfig(patch: Partial<AiConfig>): AiConfig {
  const next: AiConfig = { ...loadAiConfig(), ...patch };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearAiLocalData(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(AI_CONFIG_KEY);
      window.localStorage.removeItem(AI_USAGE_KEY);
    }
  } catch {
    // Ignore
  }
}

export function loadAiUsage(now: Date = new Date()): AiUsageRecord {
  const today = todayKey(now);
  try {
    if (typeof window === 'undefined') return { date: today, used: 0 };
    const raw = window.localStorage.getItem(AI_USAGE_KEY);
    if (!raw) return { date: today, used: 0 };
    const parsed = JSON.parse(raw) as Partial<AiUsageRecord>;
    if (parsed.date !== today) return { date: today, used: 0 };
    const used = typeof parsed.used === 'number' && Number.isFinite(parsed.used) ? Math.max(0, Math.floor(parsed.used)) : 0;
    return { date: today, used };
  } catch {
    return { date: today, used: 0 };
  }
}

export function getAiQuotaStatus(
  mode: AiMode,
  usage?: AiUsageRecord,
  now: Date = new Date()
): AiQuotaStatus {
  const today = todayKey(now);
  const current = usage && usage.date === today ? usage : loadAiUsage(now);
  const limit = getAiDailyLimit(mode);
  const used = current.date === today ? current.used : 0;
  return {
    date: today,
    used,
    limit,
    remaining: Math.max(0, limit - used),
  };
}

export function canConsumeAiQuota(
  mode: AiMode,
  usage?: AiUsageRecord,
  now: Date = new Date()
): boolean {
  const status = getAiQuotaStatus(mode, usage, now);
  return status.limit > 0 && status.remaining > 0;
}

export function consumeAiQuota(mode: AiMode, now: Date = new Date()): AiQuotaStatus {
  const today = todayKey(now);
  const current = loadAiUsage(now);
  const next: AiUsageRecord = {
    date: today,
    used: (current.date === today ? current.used : 0) + 1,
  };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(AI_USAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore
  }
  return getAiQuotaStatus(mode, next, now);
}

/**
 * Escudo anti-fugas obligatorio antes de cualquier envío externo a IA.
 * Enmascara IBAN, tarjetas, cuentas, DNI/NIE, teléfonos, emails y nombres propios,
 * y audita el resultado: si detecta cualquier residuo sensible, bloquea la llamada.
 */
export function prepareSafeAiPayload(
  rawText: string,
  extraPrivateTerms: string[] = []
): SafePayloadResult {
  const cleanedTerms = extraPrivateTerms
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  const sanitized = sanitizeFinanceText(rawText, {
    strictPersonalNames: true,
    extraPrivateTerms: cleanedTerms,
  });
  const audit = auditFinancialTextsForPii([sanitized.text], cleanedTerms);
  if (!audit.clean) {
    return {
      safe: false,
      text: '',
      redactedCount: sanitized.redactedCount,
      blockedReason: `PII audit blocked (${Object.keys(audit.counts).join(', ')})`,
    };
  }
  return {
    safe: true,
    text: sanitized.text,
    redactedCount: sanitized.redactedCount,
  };
}

function buildLocalLimitedResponse(sanitizedText: string, locale: Locale): string {
  const isEn = locale === 'en';
  const lines = sanitizedText.split('\n').map((l) => l.trim()).filter(Boolean);
  const catLines = lines.filter((l) => l.startsWith('- ')).slice(0, 3);
  const scoreLine = lines.find((l) => /puntuación|health score/i.test(l)) ?? '';
  const paceLine = lines.find((l) => /gasto actual|spent so far/i.test(l)) ?? '';

  if (isEn) {
    const tips = [
      catLines.length > 0
        ? `1. Top spending focus: ${catLines.map((c) => c.slice(2)).join(' · ')}. Trimming 8–10% from your top variable category frees the biggest cushion with least effort.`
        : '1. Log a few expenses this month so Nexo can pinpoint your biggest savings category.',
      paceLine
        ? `2. Pace check: ${paceLine}. Review mid-month subscriptions and small repeat purchases to keep month-end predictable.`
        : '2. Keep recurring bills and variable spend separated so your cushion stays clear.',
      '3. Couple rule: set a weekly 5-minute check-in to tag shared vs. personal charges before month-end.',
    ];
    return [
      scoreLine ? `📊 ${scoreLine}` : '',
      ...tips,
      '\n💡 Limited local mode active (no external key). Add your own free Gemini or Groq key in Nosotros → Ajustes for deeper personalized AI analysis.',
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  const tips = [
    catLines.length > 0
      ? `1. Foco principal: ${catLines.map((c) => c.slice(2)).join(' · ')}. Ajustar un 8–10 % en la categoría variable más alta genera el mayor ahorro con mínimo esfuerzo.`
      : '1. Añade algunos movimientos del mes para detectar exactamente en qué categoría puedes ahorrar primero.',
    paceLine
      ? `2. Ritmo del mes: ${paceLine}. Revisa suscripciones y gastos hormiga a mitad de mes para evitar sustos al cierre.`
      : '2. Separa fijos y variables para tener siempre claro el colchón real restante.',
    '3. Hábito en pareja: una revisión rápida de 5 minutos por semana evita que se acumulen ajustes pendientes a fin de mes.',
  ];
  return [
    scoreLine ? `📊 ${scoreLine}` : '',
    ...tips,
    '\n💡 Estás usando el modo limitado local (sin clave propia). Si añades tu clave gratuita de Gemini o Groq en Nosotros → Ajustes → IA, tendrás consejos generativos mucho más finos.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

async function callGemini(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<{ ok: boolean; text?: string; error?: string }> {
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastError = 'Gemini request failed';

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 480,
        },
      }),
    });

    if (res.status === 404) {
      lastError = `Model ${model} not available`;
      continue;
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        ok: false,
        error:
          res.status === 400 || res.status === 401 || res.status === 403
            ? 'Clave API de Gemini no válida o sin permisos.'
            : res.status === 429
            ? 'Has alcanzado el límite temporal gratuito de Gemini. Prueba en unos minutos.'
            : `Error de Gemini (${res.status})${errText ? ': revisa tu clave' : ''}`,
      };
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();
    if (text) return { ok: true, text };
    lastError = 'Empty response from Gemini';
  }

  return { ok: false, error: lastError };
}

async function callGroq(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<{ ok: boolean; text?: string; error?: string }> {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      temperature: 0.45,
      max_tokens: 480,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    return {
      ok: false,
      error:
        res.status === 401 || res.status === 403
          ? 'Clave API de Groq no válida o sin permisos.'
          : res.status === 429
          ? 'Has alcanzado el límite temporal gratuito de Groq. Prueba en unos minutos.'
          : `Error de Groq (${res.status})`,
    };
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) return { ok: false, error: 'Respuesta vacía de Groq' };
  return { ok: true, text };
}

export async function runSafeAiAnalysis(params: {
  prompt: string;
  extraPrivateTerms?: string[];
  locale: Locale;
  config?: AiConfig;
}): Promise<AiAnalysisResult> {
  const isEn = params.locale === 'en';
  const cfg = params.config ?? loadAiConfig();
  const quotaBefore = getAiQuotaStatus(cfg.mode);

  if (cfg.mode === 'off') {
    return {
      ok: false,
      quota: quotaBefore,
      error: isEn
        ? 'AI assistant is turned off in Settings.'
        : 'La IA está desactivada en Nosotros → Ajustes.',
    };
  }

  if (!canConsumeAiQuota(cfg.mode)) {
    return {
      ok: false,
      quota: quotaBefore,
      hintByok: cfg.mode === 'limited',
      error: isEn
        ? `Daily limit reached (${quotaBefore.used}/${quotaBefore.limit}). Come back tomorrow${cfg.mode === 'limited' ? ' or add your own free API key in Settings.' : '.'}`
        : `Límite diario alcanzado (${quotaBefore.used}/${quotaBefore.limit}). Vuelve mañana${cfg.mode === 'limited' ? ' o añade tu propia clave gratuita en Ajustes.' : '.'}`,
    };
  }

  const safePayload = prepareSafeAiPayload(params.prompt, params.extraPrivateTerms);
  if (!safePayload.safe) {
    return {
      ok: false,
      quota: quotaBefore,
      error: isEn
        ? 'Privacy shield blocked this request because sensitive data was detected.'
        : 'El escudo anti-fugas bloqueó el envío porque detectó datos personales.',
    };
  }

  const systemPrompt = isEn
    ? 'You are Nexo Smart Coach, a warm, practical couple-finance assistant. Respond concisely in English with 3 concrete bullet tips based strictly on the anonymized aggregates provided. Never ask for bank credentials, IBANs, or personal names.'
    : 'Eres Nexo Inteligente, un asesor práctico, cercano y realista de economía del hogar en pareja. Responde en español de forma concisa con 3 consejos concretos basados únicamente en los totales y porcentajes anónimos recibidos. Nunca pidas IBAN, tarjetas, contraseñas ni nombres personales.';

  if (cfg.mode === 'byok') {
    const trimmedKey = cfg.apiKey.trim();
    if (!trimmedKey) {
      return {
        ok: false,
        quota: quotaBefore,
        hintByok: true,
        error: isEn
          ? 'Add your Gemini or Groq API key in Nosotros → Ajustes → AI.'
          : 'Añade tu clave gratuita de Gemini o Groq en Nosotros → Ajustes → IA.',
      };
    }

    try {
      const response =
        cfg.provider === 'groq'
          ? await callGroq(trimmedKey, systemPrompt, safePayload.text)
          : await callGemini(trimmedKey, systemPrompt, safePayload.text);

      if (!response.ok || !response.text) {
        return {
          ok: false,
          quota: quotaBefore,
          error: response.error ?? (isEn ? 'AI request failed.' : 'No se pudo consultar la IA.'),
        };
      }

      const nextQuota = consumeAiQuota(cfg.mode);
      return {
        ok: true,
        answer: response.text,
        source: cfg.provider,
        quota: nextQuota,
        sanitizedText: safePayload.text,
      };
    } catch {
      return {
        ok: false,
        quota: quotaBefore,
        error: isEn
          ? 'Network error contacting the AI provider.'
          : 'Error de conexión al contactar con tu proveedor de IA.',
      };
    }
  }

  // Limited mode: optional proxy if configured, otherwise smart local fallback (still counted against 8/day)
  const proxyUrl = (import.meta.env.VITE_NEXO_AI_PROXY_URL as string | undefined)?.trim();
  if (proxyUrl) {
    try {
      const res = await fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: safePayload.text, locale: params.locale }),
      });
      if (res.ok) {
        const data = (await res.json()) as { answer?: string; text?: string };
        const answer = (data.answer ?? data.text ?? '').trim();
        if (answer) {
          const nextQuota = consumeAiQuota(cfg.mode);
          return {
            ok: true,
            answer,
            source: 'proxy',
            quota: nextQuota,
            sanitizedText: safePayload.text,
          };
        }
      }
    } catch {
      // Fallback below
    }
  }

  const nextQuota = consumeAiQuota(cfg.mode);
  return {
    ok: true,
    answer: buildLocalLimitedResponse(safePayload.text, params.locale),
    source: 'local_limited',
    quota: nextQuota,
    sanitizedText: safePayload.text,
    hintByok: true,
  };
}

export async function testAiConnection(
  provider: AiProvider,
  apiKey: string
): Promise<{ ok: boolean; message: string }> {
  const key = apiKey.trim();
  if (!key) {
    return { ok: false, message: 'Introduce primero una clave API.' };
  }
  try {
    const res =
      provider === 'groq'
        ? await callGroq(key, 'Reply with OK only.', 'Ping')
        : await callGemini(key, 'Reply with OK only.', 'Ping');
    if (res.ok) {
      return {
        ok: true,
        message:
          provider === 'groq'
            ? 'Conexión con Groq correcta.'
            : 'Conexión con Google Gemini correcta.',
      };
    }
    return { ok: false, message: res.error ?? 'No se pudo validar la clave.' };
  } catch {
    return { ok: false, message: 'Error de red al probar la clave.' };
  }
}
