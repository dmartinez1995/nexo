import type { MatchCategory } from '../types/nexo';

export interface CuratedMatchIdea {
  id: string;
  title: string;
  description: string;
  category: MatchCategory;
  emoji: string;
}

/**
 * Catálogo ampliado de 24 ideas auténticas de planes en pareja
 * (sin el cliché de la reina pepiada).
 */
export const DEFAULT_MATCH_IDEAS: CuratedMatchIdea[] = [
  {
    id: 'm-seed-1',
    title: 'Arepas con queso blanco y perico',
    description: 'Arepitas crujientes recién hechas con queso rallado, mantequilla y café.',
    category: 'cenas',
    emoji: '🫓',
  },
  {
    id: 'm-seed-2',
    title: 'Paseo al atardecer y helado',
    description: 'Dejar el celular una hora y caminar sin apuro.',
    category: 'finde',
    emoji: '🍦',
  },
  {
    id: 'm-seed-3',
    title: 'Tequeños, tabla de quesos y vino',
    description: 'Velas en la sala, playlist tranquila y cero pantallas.',
    category: 'en_casa',
    emoji: '🧀',
  },
  {
    id: 'm-seed-4',
    title: 'Sushi en el sitio favorito',
    description: 'Pedir para llevar o cenar sin mirar reloj.',
    category: 'cenas',
    emoji: '🍣',
  },
  {
    id: 'm-seed-5',
    title: 'Juegos de mesa y cotufas',
    description: 'Revancha pendiente y premio sorpresa.',
    category: 'en_casa',
    emoji: '🎲',
  },
  {
    id: 'm-seed-6',
    title: 'Desayuno criollo el domingo',
    description: 'Arepas, perico, queso blanco y café recién colado.',
    category: 'finde',
    emoji: '☕',
  },
  {
    id: 'm-seed-7',
    title: 'Cine en casa con fuerte de almohadas',
    description: 'Peli elegida a suerte, manta y chocolate caliente.',
    category: 'en_casa',
    emoji: '🎬',
  },
  {
    id: 'm-seed-8',
    title: 'Picnic en el parque',
    description: 'Manta, frutas frescas y tarde de sol.',
    category: 'finde',
    emoji: '🧺',
  },
  {
    id: 'm-seed-9',
    title: 'Cachapas con queso de mano',
    description: 'Bien doraditas, con bastante mantequilla y papelón frío.',
    category: 'cenas',
    emoji: '🌽',
  },
  {
    id: 'm-seed-10',
    title: 'Noche de tapas y vino',
    description: 'Tres platitos ricos para compartir, buena charla y cero apuro.',
    category: 'cenas',
    emoji: '🍷',
  },
  {
    id: 'm-seed-11',
    title: 'Pasta casera desde cero',
    description: 'Hacer la salsa juntos, parmesano recién rallado y música tranquila.',
    category: 'cenas',
    emoji: '🍝',
  },
  {
    id: 'm-seed-12',
    title: 'Tacos y guacamole casero',
    description: 'Preparar los toppings en la mesa y armar los tacos al gusto.',
    category: 'cenas',
    emoji: '🌮',
  },
  {
    id: 'm-seed-13',
    title: 'Ramen o comida asiática',
    description: 'Caldo calentito o gyozas en un sitio nuevo del barrio.',
    category: 'cenas',
    emoji: '🍜',
  },
  {
    id: 'm-seed-14',
    title: 'Hamburguesas caseras gourmet',
    description: 'Pan brioche, queso fundido, patatas gajo y película después.',
    category: 'cenas',
    emoji: '🍔',
  },
  {
    id: 'm-seed-15',
    title: 'Pizza casera desde cero',
    description: 'Cada uno diseña su mitad con ingredientes favoritos.',
    category: 'cenas',
    emoji: '🍕',
  },
  {
    id: 'm-seed-16',
    title: 'Brunch casero de domingo',
    description: 'Tostadas de aguacate, huevos, fruta fresca y café de especialidad.',
    category: 'finde',
    emoji: '🥞',
  },
  {
    id: 'm-seed-17',
    title: 'Café de especialidad y caminata',
    description: 'Probar una cafetería nueva y caminar sin rumbo fijo.',
    category: 'finde',
    emoji: '☕',
  },
  {
    id: 'm-seed-18',
    title: 'Ruta de miradores al atardecer',
    description: 'Llevar agua o termo y disfrutar la vista con calma.',
    category: 'finde',
    emoji: '🌅',
  },
  {
    id: 'm-seed-19',
    title: 'Excursión a un pueblo cercano',
    description: 'Mañana de paseo, mercado local y almuerzo rico.',
    category: 'finde',
    emoji: '🏡',
  },
  {
    id: 'm-seed-20',
    title: 'Museo o exposición + postre',
    description: 'Plan cultural distinto y cerrar con algo dulce.',
    category: 'finde',
    emoji: '🎨',
  },
  {
    id: 'm-seed-21',
    title: 'Spa y masajes en casa',
    description: 'Velas, aceite aromático, música suave y turnos de 20 minutos.',
    category: 'en_casa',
    emoji: '🕯️',
  },
  {
    id: 'm-seed-22',
    title: 'Cata de quesos, frutas y vino',
    description: 'Montar una tabla bonita en la sala sin pantallas.',
    category: 'en_casa',
    emoji: '🍇',
  },
  {
    id: 'm-seed-23',
    title: 'Noche de karaoke o trivia en pareja',
    description: 'Canciones nostálgicas y preguntas divertidas con premio.',
    category: 'en_casa',
    emoji: '🎤',
  },
  {
    id: 'm-seed-24',
    title: 'Hornear postre juntos',
    description: 'Brownies, galletas o tarta de limón para toda la semana.',
    category: 'en_casa',
    emoji: '🍪',
  },
];
