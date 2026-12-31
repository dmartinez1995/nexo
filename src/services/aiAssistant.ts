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
export const AI_GEMINI_MODEL_KEY = 'nexo_ai_gemini_model_v1';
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
      window.localStorage.removeItem(AI_GEMINI_MODEL_KEY);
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

export function cleanApiKey(raw: string): string {
  return raw.replace(/[\s"'`]/g, '');
}

interface GeminiErrorPayload {
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function formatGeminiError(status: number, rawBody: string): string {
  let msg = '';
  let gStatus = '';
  try {
    const parsed = JSON.parse(rawBody) as GeminiErrorPayload;
    msg = parsed.error?.message?.trim() ?? '';
    gStatus = parsed.error?.status?.trim() ?? '';
  } catch {
    msg = rawBody.slice(0, 140).trim();
  }

  const lower = msg.toLowerCase();
  if (lower.includes('api key not valid') || lower.includes('api_key_invalid')) {
    return 'Clave de Gemini no válida. Asegúrate de copiarla completa desde aistudio.google.com/apikey (puede empezar por AIza... o AQ....).';
  }
  if (lower.includes('access_token_type_unsupported')) {
    return 'Google rechazó el tipo de clave AQ. (error conocido ACCESS_TOKEN_TYPE_UNSUPPORTED de Google). Crea otra clave en AI Studio o usa Groq (gsk_..., gratis sin tarjeta en console.groq.com/keys).';
  }
  if (lower.includes('referer') || lower.includes('referrer') || lower.includes('requests from referer')) {
    return 'Tu clave tiene restricción de dominio web (HTTP referrer). Quítala o ponla en "Ninguna" en Google Cloud / AI Studio para usarla en el APK.';
  }
  if (lower.includes('api has not been used') || lower.includes('disabled')) {
    return 'La API "Generative Language API" no está habilitada para esa clave. Crea una clave nueva en aistudio.google.com/apikey.';
  }
  if (status === 429 && /limit:\s*0/i.test(msg)) {
    return 'Tu cuenta gratuita de Google AI Studio tiene cuota 0 en estos modelos (común en UE/España). Puedes activar facturación en AI Studio o usar Groq (gsk_..., gratis sin tarjeta en console.groq.com/keys).';
  }
  if (status === 429 || gStatus === 'RESOURCE_EXHAUSTED') {
    return `Cuota temporal agotada en Gemini${msg ? `: ${msg}` : '.'}`;
  }
  if (status === 400 || status === 401 || status === 403) {
    return `Gemini rechazó la clave (${status})${msg ? `: ${msg}` : '.'}`;
  }
  return `Error de Gemini (${status})${msg ? `: ${msg}` : ''}`;
}

export async function discoverGeminiModels(
  apiKey: string
): Promise<{ models: string[]; error?: string }> {
  const key = cleanApiKey(apiKey);
  const url = 'https://generativelanguage.googleapis.com/v1beta/models';
  const res = await fetch(url, {
    headers: { 'x-goog-api-key': key },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return { models: [], error: formatGeminiError(res.status, errText) };
  }
  const data = (await res.json()) as {
    models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
  };
  const excludedRe = /-(omni|image|tts|audio|robotics|computer-use|embedding|aqa|vision)/i;
  const candidates = (data.models ?? [])
    .filter((m) => (m.supportedGenerationMethods ?? []).includes('generateContent'))
    .map((m) => (m.name ?? '').replace(/^models\//, ''))
    .filter((n) => (n.startsWith('gemini-') || n.startsWith('gemma-3-')) && !excludedRe.test(n));

  const rank = (name: string): number => {
    if (name === 'gemini-2.5-flash') return 0;
    if (name === 'gemini-2.5-flash-lite') return 1;
    if (name === 'gemini-flash-latest') return 2;
    if (name === 'gemini-3-flash' || name === 'gemini-3-flash-preview') return 3;
    if (name.startsWith('gemini-') && name.includes('flash')) return 4;
    if (name === 'gemini-2.0-flash') return 5;
    if (name === 'gemma-3-27b-it') return 6;
    if (name === 'gemma-3-12b-it') return 7;
    if (name.startsWith('gemma-3-')) return 8;
    return 9;
  };
  candidates.sort((a, b) => rank(a) - rank(b) || b.localeCompare(a));
  return { models: Array.from(new Set(candidates)) };
}

async function callGeminiVertexExpress(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<{ ok: boolean; text?: string; model?: string }> {
  const url = `https://aiplatform.googleapis.com/v1beta1/publishers/google/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.45,
        maxOutputTokens: 480,
      },
    }),
  });
  if (!res.ok) return { ok: false };
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();
  return text ? { ok: true, text, model: `${model} (Vertex)` } : { ok: false };
}

async function callGemini(
  rawApiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<{ ok: boolean; text?: string; model?: string; error?: string }> {
  const apiKey = cleanApiKey(rawApiKey);
  let cachedModel: string | null = null;
  try {
    if (typeof window !== 'undefined') {
      cachedModel = window.localStorage.getItem(AI_GEMINI_MODEL_KEY);
    }
  } catch {
    cachedModel = null;
  }

  const preferred = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-flash-latest', 'gemma-3-27b-it'];
  const tried = new Set<string>();
  let queue = cachedModel ? [cachedModel, ...preferred.filter((m) => m !== cachedModel)] : [...preferred];
  let discovered = false;
  let lastError = 'Gemini request failed';

  for (let i = 0; i < queue.length; i++) {
    const model = queue[i];
    if (tried.has(model)) continue;
    tried.add(model);

    const isGemma = model.startsWith('gemma-');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const bodyPayload = isGemma
      ? {
          contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: {
            temperature: 0.45,
            maxOutputTokens: 480,
          },
        }
      : {
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.45,
            maxOutputTokens: 480,
          },
        };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(bodyPayload),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      const isModelMissing =
        res.status === 404 ||
        (res.status === 400 && /not found|not supported for generatecontent/i.test(errText));
      const isFreeTierLimitZero = res.status === 429 && /limit:\s*0/i.test(errText);

      if (isModelMissing || isFreeTierLimitZero) {
        lastError = isFreeTierLimitZero
          ? formatGeminiError(res.status, errText)
          : `Modelo ${model} no disponible en esta cuenta`;
        if (!discovered) {
          discovered = true;
          const found = await discoverGeminiModels(apiKey).catch(() => ({ models: [] }));
          if (found.models.length > 0) {
            queue = [...queue, ...found.models.filter((m) => !tried.has(m)).slice(0, 6)];
          }
        }
        continue;
      }

      if (apiKey.startsWith('AQ.') && (res.status === 401 || res.status === 403)) {
        for (const vModel of ['gemini-2.5-flash', 'gemini-2.5-flash-lite']) {
          const vRes = await callGeminiVertexExpress(apiKey, vModel, systemPrompt, userPrompt).catch(
            () => null
          );
          if (vRes?.ok && vRes.text) {
            return { ok: true, text: vRes.text, model: vRes.model };
          }
        }
      }

      return { ok: false, error: formatGeminiError(res.status, errText) };
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();
    if (text) {
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(AI_GEMINI_MODEL_KEY, model);
        }
      } catch {
        // Ignore storage errors
      }
      return { ok: true, text, model };
    }
    lastError = 'Respuesta vacía de Gemini';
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
  const key = cleanApiKey(apiKey);
  if (!key) {
    return { ok: false, message: 'Introduce primero una clave API.' };
  }
  if (provider === 'gemini' && !key.startsWith('AIza') && !key.startsWith('AQ.')) {
    return {
      ok: false,
      message:
        'Las claves de Google Gemini empiezan por "AIza..." o "AQ....". Copia la clave completa desde aistudio.google.com/apikey.',
    };
  }
  try {
    if (provider === 'gemini') {
      const res = await callGemini(key, 'Reply with OK only.', 'Ping');
      if (res.ok) {
        return {
          ok: true,
          message: `Conectado con Google Gemini (${res.model ?? 'OK'}).`,
        };
      }
      return { ok: false, message: res.error ?? 'No se pudo validar la clave de Gemini.' };
    }

    const res = await callGroq(key, 'Reply with OK only.', 'Ping');
    if (res.ok) {
      return { ok: true, message: 'Conexión con Groq correcta.' };
    }
    return { ok: false, message: res.error ?? 'No se pudo validar la clave de Groq.' };
  } catch {
    return {
      ok: false,
      message: 'Error de red al probar la clave. Revisa tu conexión a internet.',
    };
  }
}
