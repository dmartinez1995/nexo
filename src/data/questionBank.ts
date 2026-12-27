import type { Locale, QuestionCategory } from '../types/nexo';

export interface BankQuestion {
  id: string;
  category: QuestionCategory;
  emoji: string;
  text: Record<Locale, string>;
  placeholder: Record<Locale, string>;
}

export const QUESTION_CATEGORY_LABELS: Record<QuestionCategory, Record<Locale, string>> = {
  comida: {
    'es-VE': 'Comida y antojos',
    'es-ES': 'Comida y antojos',
    en: 'Food & cravings',
  },
  gustos: {
    'es-VE': 'Gustos y detalles',
    'es-ES': 'Gustos y detalles',
    en: 'Tastes & gifts',
  },
  romance: {
    'es-VE': 'Cariño y pareja',
    'es-ES': 'Cariño y pareja',
    en: 'Love & connection',
  },
  suenos: {
    'es-VE': 'Planes y sueños',
    'es-ES': 'Planes y sueños',
    en: 'Plans & dreams',
  },
  trivia: {
    'es-VE': 'Trivia divertida',
    'es-ES': 'Trivia divertida',
    en: 'Fun trivia',
  },
  rutina: {
    'es-VE': 'Día a día',
    'es-ES': 'Día a día',
    en: 'Daily vibe',
  },
};

/**
 * Banco de preguntas diseñado con doble propósito:
 * 1) Crear una base de datos útil para consentir y regalar a tu pareja.
 * 2) Servir de base para un futuro juego de Trivia («¿Qué tanto nos conocemos?»).
 */
export const QUESTION_BANK: BankQuestion[] = [
  {
    id: 'q-sweet-craving',
    category: 'comida',
    emoji: '🍫',
    text: {
      'es-VE': '¿Qué dulce o chuchería te alegra el día al instante?',
      'es-ES': '¿Qué dulce o capricho te alegra el día al instante?',
      en: 'What sweet treat instantly makes your day better?',
    },
    placeholder: {
      'es-VE': 'Ej: Samba de fresa, chocolate oscuro, torta tres leches...',
      'es-ES': 'Ej: Chocolate negro, cruasán de pistacho, gominolas...',
      en: 'E.g. Dark chocolate, strawberry cake, cookies...',
    },
  },
  {
    id: 'q-comfort-meal',
    category: 'comida',
    emoji: '🫓',
    text: {
      'es-VE': 'Si hoy te tocara cenar tu comida favorita hecha con cariño, ¿qué sería?',
      'es-ES': 'Si hoy te tocara cenar tu comida favorita casera, ¿qué sería?',
      en: 'If someone cooked your ultimate comfort dinner tonight, what would it be?',
    },
    placeholder: {
      'es-VE': 'Ej: Arepa de reina pepiada con maltín bien frío...',
      'es-ES': 'Ej: Tortilla de patatas poco hecha o pasta al pesto...',
      en: 'E.g. Homemade ramen, tacos, creamy pasta...',
    },
  },
  {
    id: 'q-coffee-drink',
    category: 'comida',
    emoji: '☕',
    text: {
      'es-VE': '¿Cómo te gusta exactamente tu café o bebida de la mañana?',
      'es-ES': '¿Cómo te gusta exactamente tu café o bebida de la mañana?',
      en: 'How do you take your exact morning coffee or drink?',
    },
    placeholder: {
      'es-VE': 'Ej: Marrón clarito sin azúcar, café con leche frío...',
      'es-ES': 'Ej: Cortado con leche de avena y sin azúcar...',
      en: 'E.g. Iced oat latte, black coffee, matcha...',
    },
  },
  {
    id: 'q-flowers-or-detail',
    category: 'gustos',
    emoji: '💐',
    text: {
      'es-VE': '¿Qué detalle pequeño (sin ser algo caro) te derrite?',
      'es-ES': '¿Qué detalle pequeño (sin ser algo caro) te gana al instante?',
      en: 'What small, inexpensive gesture always melts your heart?',
    },
    placeholder: {
      'es-VE': 'Ej: Una nota escrita, flores amarillas, un café listo...',
      'es-ES': 'Ej: Una nota en la nevera, flores frescas, un masaje...',
      en: 'E.g. Handwritten note, fresh flowers, surprise coffee...',
    },
  },
  {
    id: 'q-gift-color',
    category: 'gustos',
    emoji: '🎨',
    text: {
      'es-VE': '¿Cuál es tu color favorito para ropa, accesorios o cosas de la casa?',
      'es-ES': '¿Cuál es tu color favorito para ropa o regalos?',
      en: 'What is your favorite color for clothes, gifts, or home stuff?',
    },
    placeholder: {
      'es-VE': 'Ej: Verde oliva, negro mate, beige, azul marino...',
      'es-ES': 'Ej: Verde salvia, terracota, crema, negro...',
      en: 'E.g. Sage green, warm beige, navy blue...',
    },
  },
  {
    id: 'q-scent',
    category: 'gustos',
    emoji: '🕯️',
    text: {
      'es-VE': '¿Qué olor te da paz? (vela, perfume, café, lluvia...)',
      'es-ES': '¿Qué olor te transmite paz? (vela, perfume, lluvia...)',
      en: 'What scent brings you instant peace?',
    },
    placeholder: {
      'es-VE': 'Ej: Vainilla suave, madera, café recién colado...',
      'es-ES': 'Ej: Higo, lavanda, ropa limpia, madera...',
      en: 'E.g. Vanilla, cedarwood, fresh rain, coffee...',
    },
  },
  {
    id: 'q-love-language',
    category: 'romance',
    emoji: '💛',
    text: {
      'es-VE': '¿Cómo sientes más el cariño: tiempo juntos, abrazos, palabras, detalles o que te ayuden?',
      'es-ES': '¿Cómo sientes más el cariño: tiempo juntos, contacto, palabras, detalles o ayuda?',
      en: 'How do you feel most loved: quality time, touch, words, gifts, or acts of service?',
    },
    placeholder: {
      'es-VE': 'Ej: Abrazos largos y que pasemos tiempo sin ver el celular...',
      'es-ES': 'Ej: Tiempo sin móviles y gestos diarios de apoyo...',
      en: 'E.g. Quality time with phones away and small daily help...',
    },
  },
  {
    id: 'q-bad-day-fix',
    category: 'romance',
    emoji: '🫂',
    text: {
      'es-VE': 'Cuando tuviste un día pesado, ¿qué es lo mejor que puede hacer tu pareja?',
      'es-ES': 'Cuando tienes un día difícil, ¿qué es lo mejor que puede hacer tu pareja?',
      en: 'After a tough day, what is the best thing your partner can do for you?',
    },
    placeholder: {
      'es-VE': 'Ej: Escucharme sin apuro y pedir algo rico para comer...',
      'es-ES': 'Ej: Un abrazo largo, silencio y preparar la cena...',
      en: 'E.g. Just listen, bring dinner, and watch a comfort show...',
    },
  },
  {
    id: 'q-perfect-sunday',
    category: 'rutina',
    emoji: '☀️',
    text: {
      'es-VE': 'Describe tu domingo perfecto en una frase.',
      'es-ES': 'Describe tu domingo perfecto en una frase.',
      en: 'Describe your perfect Sunday in one sentence.',
    },
    placeholder: {
      'es-VE': 'Ej: Desayuno con calma, playita o siesta y peli en la noche...',
      'es-ES': 'Ej: Desayuno lento, paseo al sol y peli con manta...',
      en: 'E.g. Slow brunch, sunny walk, afternoon nap, and movie...',
    },
  },
  {
    id: 'q-dream-trip',
    category: 'suenos',
    emoji: '✈️',
    text: {
      'es-VE': '¿A qué destino sueñas viajar conmigo en los próximos años?',
      'es-ES': '¿A qué destino sueñas viajar conmigo en los próximos años?',
      en: 'What dream destination do you want to visit together?',
    },
    placeholder: {
      'es-VE': 'Ej: Los Roques, Japón, Italia, Mérida...',
      'es-ES': 'Ej: Japón, Costa Amalfitana, Islandia, Bali...',
      en: 'E.g. Japan, Amalfi Coast, Iceland, Santorini...',
    },
  },
  {
    id: 'q-movie-rewatch',
    category: 'trivia',
    emoji: '🎬',
    text: {
      'es-VE': '¿Qué película o serie podrías ver mil veces sin aburrirte?',
      'es-ES': '¿Qué película o serie podrías ver mil veces sin cansarte?',
      en: 'Which movie or show could you rewatch forever?',
    },
    placeholder: {
      'es-VE': 'Ej: Interstellar, Friends, Shrek, The Office...',
      'es-ES': 'Ej: El Señor de los Anillos, Friends, Coco...',
      en: 'E.g. Friends, Interstellar, Spirited Away...',
    },
  },
  {
    id: 'q-song-mood',
    category: 'trivia',
    emoji: '🎶',
    text: {
      'es-VE': '¿Qué canción o género te sube el ánimo automático?',
      'es-ES': '¿Qué canción o estilo de música te sube el ánimo al instante?',
      en: 'Which song or music genre instantly lifts your mood?',
    },
    placeholder: {
      'es-VE': 'Ej: Salsa brava, Guaco, reggaetón viejo, indie...',
      'es-ES': 'Ej: Indie pop, rumba, clásicos de los 90...',
      en: 'E.g. 90s hits, salsa, indie chill, lo-fi...',
    },
  },
  {
    id: 'q-secret-wish',
    category: 'suenos',
    emoji: '🌟',
    text: {
      'es-VE': '¿Qué hobby o plan te gustaría aprender o probar juntos?',
      'es-ES': '¿Qué afición o plan te gustaría probar juntos?',
      en: 'What new hobby or experience would you love to try together?',
    },
    placeholder: {
      'es-VE': 'Ej: Clases de salsa, cerámica, cocinar sushi...',
      'es-ES': 'Ej: Taller de cocina, baile, senderismo, cerámica...',
      en: 'E.g. Salsa dancing, pottery, pasta-making class...',
    },
  },
  {
    id: 'q-morning-or-night',
    category: 'rutina',
    emoji: '🌙',
    text: {
      'es-VE': '¿Eres más de madrugar o de quedarte hasta tarde?',
      'es-ES': '¿Eres más de madrugar o de trasnochar?',
      en: 'Are you more of an early bird or a night owl?',
    },
    placeholder: {
      'es-VE': 'Ej: Nocturno total, me activo después de las 8 pm...',
      'es-ES': 'Ej: De mañana, me encanta aprovechar el sol...',
      en: 'E.g. Night owl, best energy after 8 PM...',
    },
  },
  {
    id: 'q-never-say-no',
    category: 'trivia',
    emoji: '✨',
    text: {
      'es-VE': '¿A qué plan nunca le dirías que no?',
      'es-ES': '¿A qué plan nunca dirías que no?',
      en: 'What plan can you literally never say no to?',
    },
    placeholder: {
      'es-VE': 'Ej: Helado en la noche, ir a ver el atardecer...',
      'es-ES': 'Ej: Un buen café con tarta, escapada espontánea...',
      en: 'E.g. Late-night ice cream, spontaneous road trip...',
    },
  },
  {
    id: 'q-dislikes-food',
    category: 'comida',
    emoji: '🚫',
    text: {
      'es-VE': '¿Qué comida o ingrediente prefieres evitar a toda costa?',
      'es-ES': '¿Qué comida o ingrediente prefieres evitar siempre?',
      en: 'What food or ingredient do you always avoid?',
    },
    placeholder: {
      'es-VE': 'Ej: Pasas en las hallacas, cilantro, picante fuerte...',
      'es-ES': 'Ej: Cilantro, aceitunas negras, picante...',
      en: 'E.g. Cilantro, olives, very spicy food...',
    },
  },
];

export function pickRandomUnanswered(
  answeredIds: Set<string>,
  count = 3
): BankQuestion[] {
  const pool = QUESTION_BANK.filter((q) => !answeredIds.has(q.id));
  const source = pool.length > 0 ? pool : QUESTION_BANK;
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}
