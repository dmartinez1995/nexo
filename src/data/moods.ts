import type { Locale } from '../types/nexo';

export type MoodGroup = 'positive' | 'affection' | 'low' | 'tense' | 'needs';

export interface MoodDefinition {
  id: string;
  emoji: string;
  group: MoodGroup;
  labels: Record<Locale, string>;
  tags: string[];
  bgClass: string;
  activeRing: string;
}

export const MOOD_CATALOG: MoodDefinition[] = [
  // Originales (6 principales en la barra rápida)
  {
    id: 'energia',
    emoji: '⚡',
    group: 'positive',
    labels: { 'es-VE': 'Con energía', 'es-ES': 'Con energía', en: 'Energized' },
    tags: ['activo', 'activa', 'pilas', 'pila', 'power', 'fuerte', 'energy'],
    bgClass: 'bg-amber-soft dark:bg-amber/20 text-[#8F6115] dark:text-[#F4CB80]',
    activeRing: 'ring-2 ring-amber border-amber',
  },
  {
    id: 'cansado',
    emoji: '😴',
    group: 'low',
    labels: { 'es-VE': 'Cansado/a', 'es-ES': 'Cansado/a', en: 'Tired' },
    tags: ['sueno', 'fatiga', 'flojo', 'sin pilas', 'sleepy', 'exhausted'],
    bgClass: 'bg-cream-deep dark:bg-night-elevated text-[#57534E] dark:text-[#D1C8BE]',
    activeRing: 'ring-2 ring-ink-soft border-ink-soft',
  },
  {
    id: 'estresado',
    emoji: '😮‍💨',
    group: 'tense',
    labels: { 'es-VE': 'Estresado/a', 'es-ES': 'Estresado/a', en: 'Stressed' },
    tags: ['presion', 'trabajo', 'tenso', 'nervios', 'stress', 'overwhelmed'],
    bgClass: 'bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-[#F5B09B]',
    activeRing: 'ring-2 ring-terracotta border-terracotta',
  },
  {
    id: 'mimoso',
    emoji: '🥰',
    group: 'affection',
    labels: { 'es-VE': 'Mimoso/a', 'es-ES': 'Mimoso/a', en: 'Affectionate' },
    tags: ['carino', 'amor', 'apapacho', 'besos', 'regaloneo', 'cuddly', 'loved'],
    bgClass: 'bg-rose-soft dark:bg-rose/20 text-rose dark:text-[#F0A6B3]',
    activeRing: 'ring-2 ring-rose border-rose',
  },
  {
    id: 'plan',
    emoji: '🎉',
    group: 'positive',
    labels: { 'es-VE': 'Con ganas de plan', 'es-ES': 'Con ganas de plan', en: 'Up for plans' },
    tags: ['salir', 'paseo', 'fiesta', 'cita', 'aventura', 'go out', 'date'],
    bgClass: 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1]',
    activeRing: 'ring-2 ring-sage border-sage',
  },
  {
    id: 'espacio',
    emoji: '🫧',
    group: 'needs',
    labels: { 'es-VE': 'Necesito espacio', 'es-ES': 'Necesito espacio', en: 'Need space' },
    tags: ['calma', 'solo', 'sola', 'respirar', 'silencio', 'quiet', 'alone'],
    bgClass: 'bg-[#EEF1F4] dark:bg-[#252A30] text-[#4C5866] dark:text-[#BCC7D4]',
    activeRing: 'ring-2 ring-[#7C8B9B] border-[#7C8B9B]',
  },

  // Positivas y energía (+5)
  {
    id: 'feliz',
    emoji: '😄',
    group: 'positive',
    labels: { 'es-VE': 'Feliz', 'es-ES': 'Feliz', en: 'Happy' },
    tags: ['contento', 'contenta', 'alegre', 'bien', 'genial', 'joy', 'glad'],
    bgClass: 'bg-amber-soft dark:bg-amber/20 text-[#8F6115] dark:text-[#F4CB80]',
    activeRing: 'ring-2 ring-amber border-amber',
  },
  {
    id: 'tranquilo',
    emoji: '😌',
    group: 'positive',
    labels: { 'es-VE': 'Tranquilo/a', 'es-ES': 'Tranquilo/a', en: 'Calm' },
    tags: ['paz', 'relajado', 'relajada', 'sereno', 'zen', 'peaceful', 'relaxed'],
    bgClass: 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1]',
    activeRing: 'ring-2 ring-sage border-sage',
  },
  {
    id: 'agradecido',
    emoji: '🙏',
    group: 'positive',
    labels: { 'es-VE': 'Agradecido/a', 'es-ES': 'Agradecido/a', en: 'Grateful' },
    tags: ['gracias', 'bendecido', 'afortunado', 'thankful'],
    bgClass: 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1]',
    activeRing: 'ring-2 ring-sage border-sage',
  },
  {
    id: 'motivado',
    emoji: '🔥',
    group: 'positive',
    labels: { 'es-VE': 'Motivado/a', 'es-ES': 'Motivado/a', en: 'Motivated' },
    tags: ['inspirado', 'productivo', 'con todo', 'on fire', 'inspired'],
    bgClass: 'bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-[#F5B09B]',
    activeRing: 'ring-2 ring-terracotta border-terracotta',
  },
  {
    id: 'creativo',
    emoji: '🎨',
    group: 'positive',
    labels: { 'es-VE': 'Creativo/a', 'es-ES': 'Creativo/a', en: 'Creative' },
    tags: ['ideas', 'arte', 'musica', 'cocinar', 'ideas'],
    bgClass: 'bg-sky-soft dark:bg-sky/20 text-sky dark:text-[#A2CAF2]',
    activeRing: 'ring-2 ring-sky border-sky',
  },

  // Afecto y pareja (+3)
  {
    id: 'romantico',
    emoji: '💘',
    group: 'affection',
    labels: { 'es-VE': 'Romántico/a', 'es-ES': 'Romántico/a', en: 'Romantic' },
    tags: ['cita', 'enamorado', 'enamorada', 'pasion', 'love', 'date night'],
    bgClass: 'bg-rose-soft dark:bg-rose/20 text-rose dark:text-[#F0A6B3]',
    activeRing: 'ring-2 ring-rose border-rose',
  },
  {
    id: 'divertido',
    emoji: '🤪',
    group: 'affection',
    labels: { 'es-VE': 'Con humor', 'es-ES': 'Con humor', en: 'Playful' },
    tags: ['risa', 'chiste', 'broma', 'gracioso', 'funny', 'silly'],
    bgClass: 'bg-amber-soft dark:bg-amber/20 text-[#8F6115] dark:text-[#F4CB80]',
    activeRing: 'ring-2 ring-amber border-amber',
  },
  {
    id: 'consentido',
    emoji: '🧸',
    group: 'affection',
    labels: { 'es-VE': 'Quiero consentirme', 'es-ES': 'Quiero mimos', en: 'Cozy vibes' },
    tags: ['consentir', 'manta', 'sofa', 'dulce', 'peli', 'cozy', 'pamper'],
    bgClass: 'bg-rose-soft dark:bg-rose/20 text-rose dark:text-[#F0A6B3]',
    activeRing: 'ring-2 ring-rose border-rose',
  },

  // Baja energía (+3)
  {
    id: 'con_sueno',
    emoji: '🥱',
    group: 'low',
    labels: { 'es-VE': 'Con sueño', 'es-ES': 'Con sueño', en: 'Sleepy' },
    tags: ['bostezo', 'dormir', 'siesta', 'cama', 'nap', 'drowsy'],
    bgClass: 'bg-cream-deep dark:bg-night-elevated text-[#57534E] dark:text-[#D1C8BE]',
    activeRing: 'ring-2 ring-ink-soft border-ink-soft',
  },
  {
    id: 'agotado',
    emoji: '🪫',
    group: 'low',
    labels: { 'es-VE': 'Sin batería', 'es-ES': 'Agotado/a', en: 'Drained' },
    tags: ['agotado', 'rendido', 'fundido', 'bateria baja', 'burnout', 'tired'],
    bgClass: 'bg-cream-deep dark:bg-night-elevated text-[#57534E] dark:text-[#D1C8BE]',
    activeRing: 'ring-2 ring-ink-soft border-ink-soft',
  },
  {
    id: 'enfermo',
    emoji: '🤒',
    group: 'low',
    labels: { 'es-VE': 'Indispuesto/a', 'es-ES': 'Malito/a', en: 'Under the weather' },
    tags: ['enfermo', 'gripe', 'dolor', 'fiebre', 'malestar', 'sick', 'unwell'],
    bgClass: 'bg-sky-soft dark:bg-sky/20 text-sky dark:text-[#A2CAF2]',
    activeRing: 'ring-2 ring-sky border-sky',
  },

  // Emociones intensas / tensión (+6)
  {
    id: 'molesto',
    emoji: '😤',
    group: 'tense',
    labels: { 'es-VE': 'Molesto/a', 'es-ES': 'Molesto/a', en: 'Annoyed' },
    tags: ['bravo', 'brava', 'enojado', 'enojada', 'enfadado', 'rabia', 'ira', 'arrecho', 'angry', 'mad', 'upset', 'irritado'],
    bgClass: 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300',
    activeRing: 'ring-2 ring-red-400 border-red-400',
  },
  {
    id: 'frustrado',
    emoji: '😣',
    group: 'tense',
    labels: { 'es-VE': 'Frustrado/a', 'es-ES': 'Frustrado/a', en: 'Frustrated' },
    tags: ['impotente', 'bloqueado', 'harto', 'harta', 'frustrated', 'stuck'],
    bgClass: 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300',
    activeRing: 'ring-2 ring-red-400 border-red-400',
  },
  {
    id: 'ansioso',
    emoji: '😰',
    group: 'tense',
    labels: { 'es-VE': 'Ansioso/a', 'es-ES': 'Ansioso/a', en: 'Anxious' },
    tags: ['preocupado', 'preocupada', 'nervioso', 'nerviosa', 'inquieto', 'anxious', 'worried'],
    bgClass: 'bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-[#F5B09B]',
    activeRing: 'ring-2 ring-terracotta border-terracotta',
  },
  {
    id: 'agobiado',
    emoji: '🤯',
    group: 'tense',
    labels: { 'es-VE': 'Agobiado/a', 'es-ES': 'Agobiado/a', en: 'Overwhelmed' },
    tags: ['saturado', 'mil cosas', 'colapsado', 'presion', 'overwhelmed'],
    bgClass: 'bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-[#F5B09B]',
    activeRing: 'ring-2 ring-terracotta border-terracotta',
  },
  {
    id: 'triste',
    emoji: '😢',
    group: 'tense',
    labels: { 'es-VE': 'Triste', 'es-ES': 'Triste', en: 'Sad' },
    tags: ['bajon', 'melancolico', 'llorar', 'decaido', 'pena', 'sad', 'down'],
    bgClass: 'bg-sky-soft dark:bg-sky/20 text-[#2E5D8B] dark:text-[#A2CAF2]',
    activeRing: 'ring-2 ring-sky border-sky',
  },
  {
    id: 'sensible',
    emoji: '🥺',
    group: 'tense',
    labels: { 'es-VE': 'Sensible', 'es-ES': 'Sensible', en: 'Sensitive' },
    tags: ['emotivo', 'emotiva', 'lloron', 'sentimental', 'delicado', 'emotional'],
    bgClass: 'bg-rose-soft dark:bg-rose/20 text-rose dark:text-[#F0A6B3]',
    activeRing: 'ring-2 ring-rose border-rose',
  },

  // Necesidades cotidianas (+3)
  {
    id: 'hambre',
    emoji: '🤤',
    group: 'needs',
    labels: { 'es-VE': 'Con hambre', 'es-ES': 'Con hambre', en: 'Hungry' },
    tags: ['antojo', 'comida', 'cena', 'comer', 'hungry', 'craving'],
    bgClass: 'bg-amber-soft dark:bg-amber/20 text-[#8F6115] dark:text-[#F4CB80]',
    activeRing: 'ring-2 ring-amber border-amber',
  },
  {
    id: 'abrazo',
    emoji: '🫂',
    group: 'needs',
    labels: { 'es-VE': 'Necesito un abrazo', 'es-ES': 'Necesito un abrazo', en: 'Need a hug' },
    tags: ['apoyo', 'abrazar', 'consolarme', 'hug', 'comfort'],
    bgClass: 'bg-rose-soft dark:bg-rose/20 text-rose dark:text-[#F0A6B3]',
    activeRing: 'ring-2 ring-rose border-rose',
  },
  {
    id: 'ocupado',
    emoji: '💻',
    group: 'needs',
    labels: { 'es-VE': 'Concentrado/a', 'es-ES': 'Concentrado/a', en: 'Focused / Busy' },
    tags: ['ocupado', 'ocupada', 'trabajando', 'estudiando', 'busy', 'focus'],
    bgClass: 'bg-[#EEF1F4] dark:bg-[#252A30] text-[#4C5866] dark:text-[#BCC7D4]',
    activeRing: 'ring-2 ring-[#7C8B9B] border-[#7C8B9B]',
  },
];

export const QUICK_MOOD_IDS = ['energia', 'cansado', 'estresado', 'mimoso', 'plan', 'espacio'] as const;

export const CUSTOM_MOOD_EMOJIS = [
  '😤', '😡', '🥲', '😭', '🫠', '🤠',
  '🥳', '😎', '🤩', '😴', '🤒', '🤕',
  '☕', '🍫', '🐶', '👶', '💪', '💛',
];

function stripAccents(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export function isCustomMoodToken(token: string): boolean {
  return token.startsWith('custom|');
}

export function encodeCustomMood(emoji: string, label: string): string {
  const safeEmoji = emoji.trim() || '💬';
  const safeLabel = label.replace(/\|/g, ' ').trim().slice(0, 28);
  return `custom|${safeEmoji}|${safeLabel}`;
}

export interface ResolvedMood {
  id: string;
  emoji: string;
  label: string;
  bgClass: string;
  activeRing: string;
  isCustom: boolean;
}

export function resolveMoodDisplay(token: string, locale: Locale): ResolvedMood {
  if (isCustomMoodToken(token)) {
    const parts = token.split('|');
    const emoji = parts[1] || '💬';
    const label = parts.slice(2).join('|') || (locale === 'en' ? 'Custom' : 'Personalizado');
    return {
      id: token,
      emoji,
      label,
      bgClass: 'bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA]',
      activeRing: 'ring-2 ring-terracotta border-terracotta',
      isCustom: true,
    };
  }
  const found = MOOD_CATALOG.find((m) => m.id === token);
  if (found) {
    return {
      id: found.id,
      emoji: found.emoji,
      label: found.labels[locale],
      bgClass: found.bgClass,
      activeRing: found.activeRing,
      isCustom: false,
    };
  }
  return {
    id: token,
    emoji: '✨',
    label: token,
    bgClass: 'bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA]',
    activeRing: 'ring-2 ring-terracotta border-terracotta',
    isCustom: true,
  };
}

export function searchMoods(query: string, locale: Locale): MoodDefinition[] {
  const clean = stripAccents(query);
  if (!clean) return MOOD_CATALOG;
  const matched = MOOD_CATALOG.filter((m) => {
    const labelEs = stripAccents(m.labels['es-VE']);
    const labelEsSpain = stripAccents(m.labels['es-ES']);
    const labelEn = stripAccents(m.labels.en);
    if (labelEs.includes(clean) || labelEsSpain.includes(clean) || labelEn.includes(clean)) {
      return true;
    }
    return m.tags.some((tag) => stripAccents(tag).includes(clean));
  });
  return matched.sort((a, b) => {
    const aLabel = stripAccents(a.labels[locale]);
    const bLabel = stripAccents(b.labels[locale]);
    const aRank = aLabel.startsWith(clean) ? 0 : aLabel.includes(clean) ? 1 : 2;
    const bRank = bLabel.startsWith(clean) ? 0 : bLabel.includes(clean) ? 1 : 2;
    return aRank - bRank;
  });
}
