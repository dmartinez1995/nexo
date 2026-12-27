import type { CycleConfig, CyclePhaseId } from '../types/nexo';
import { diffDaysLocal, getTodayLocal, parseLocalDate } from './dates';

export interface CyclePhaseMeta {
  id: CyclePhaseId;
  label: string;
  shortLabel: string;
  emoji: string;
  color: string;
  softBgClass: string;
  textColorClass: string;
  energyLevel: string;
  personalSummary: string;
  partnerTipTitle: string;
  partnerTipBody: string;
  partnerIdeas: string[];
}

export const CYCLE_PHASES: Record<CyclePhaseId, CyclePhaseMeta> = {
  menstrual: {
    id: 'menstrual',
    label: 'Fase Menstrual',
    shortLabel: 'Menstrual',
    emoji: '🌙',
    color: '#C86D7C',
    softBgClass: 'bg-rose-soft dark:bg-rose/20',
    textColorClass: 'text-rose dark:text-[#F0A6B3]',
    energyLevel: 'Baja · Modo refugio',
    personalSummary: 'Tu cuerpo pide calma, calor y descanso sin culpa. Prioriza lo esencial.',
    partnerTipTitle: 'Modo cuidado extra',
    partnerTipBody:
      'Los primeros días suelen traer menos energía o molestias. Un gesto sencillo sin tener que pedirlo vale oro.',
    partnerIdeas: ['Preparar una infusión o bolsa caliente', 'Asumir la cena hoy', 'Plan tranquilo de manta y peli'],
  },
  follicular: {
    id: 'follicular',
    label: 'Fase Folicular',
    shortLabel: 'Folicular',
    emoji: '🌱',
    color: '#5E8B7E',
    softBgClass: 'bg-sage-soft dark:bg-sage/20',
    textColorClass: 'text-sage dark:text-[#9FD0C1]',
    energyLevel: 'En subida · Creativa',
    personalSummary: 'La energía vuelve poco a poco. Buen momento para planes nuevos, charlas y proyectos.',
    partnerTipTitle: 'Viento a favor para planes',
    partnerTipBody:
      'Suele haber más chispa, optimismo y ganas de probar cosas diferentes. Ideal para proponer una cita o escapada.',
    partnerIdeas: ['Estrenar ese restaurante nuevo', 'Organizar un plan al aire libre', 'Soñar juntos próximas escapadas'],
  },
  ovulation: {
    id: 'ovulation',
    label: 'Ovulación',
    shortLabel: 'Ovulación',
    emoji: '☀️',
    color: '#D49A3A',
    softBgClass: 'bg-amber-soft dark:bg-amber/20',
    textColorClass: 'text-[#9E6B18] dark:text-[#F2C97D]',
    energyLevel: 'Máxima · Radiante',
    personalSummary: 'Pico de vitalidad, conexión social y confianza. Disfrútalo y aprovecha tu impulso.',
    partnerTipTitle: 'Energía al máximo',
    partnerTipBody:
      'Es la etapa más sociable y vital del ciclo. Un momento genial para conectar a fondo, salir y celebrar lo cotidiano.',
    partnerIdeas: ['Noche de cita especial', 'Elogio sincero y espontáneo', 'Plan con amigos o baile'],
  },
  luteal: {
    id: 'luteal',
    label: 'Fase Lútea',
    shortLabel: 'Lútea',
    emoji: '🍂',
    color: '#D96B4F',
    softBgClass: 'bg-terracotta-soft dark:bg-terracotta/20',
    textColorClass: 'text-terracotta dark:text-[#F5B09B]',
    energyLevel: 'Descendente · Sensible',
    personalSummary: 'Toca bajar el ritmo, proteger tus límites y cuidarte con comidas ricas y descanso.',
    partnerTipTitle: 'Paciencia, escucha y detalles',
    partnerTipBody:
      'La energía suele bajar y la sensibilidad subir en estos días. Escuchar sin querer “arreglar” rápido y quitar carga mental suma muchísimo.',
    partnerIdeas: ['Traer su snack o chocolate favorito', 'Adelantar una tarea de casa', 'Preguntar: ¿escucha o solución?'],
  },
};

export interface CycleStatus {
  dayOfCycle: number;
  cycleLength: number;
  periodLength: number;
  daysUntilNextPeriod: number;
  progress: number; // 0..1
  phase: CyclePhaseMeta;
  ovulationDay: number;
}

/**
 * Calcula día del ciclo, fase y días hasta el próximo periodo a partir de
 * `lastPeriodStart`, `cycleLength` y `periodLength`.
 */
export function calculateCycleStatus(
  config: Pick<CycleConfig, 'lastPeriodStart' | 'cycleLength' | 'periodLength'>,
  referenceDate: Date = getTodayLocal()
): CycleStatus {
  const cycleLength = Math.max(20, Math.min(45, Math.round(config.cycleLength || 28)));
  const periodLength = Math.max(2, Math.min(10, Math.round(config.periodLength || 5)));

  const start = parseLocalDate(config.lastPeriodStart);
  const rawDiff = diffDaysLocal(referenceDate, start);

  // Modulo positivo para manejar cualquier fecha pasada (o futura si se acaba de ajustar)
  const zeroBasedDay = ((rawDiff % cycleLength) + cycleLength) % cycleLength;
  const dayOfCycle = zeroBasedDay + 1;
  const daysUntilNextPeriod = cycleLength - zeroBasedDay;

  const ovulationDay = Math.max(periodLength + 3, cycleLength - 14);

  let phaseId: CyclePhaseId;
  if (dayOfCycle <= periodLength) {
    phaseId = 'menstrual';
  } else if (dayOfCycle < ovulationDay - 1) {
    phaseId = 'follicular';
  } else if (dayOfCycle <= ovulationDay + 1) {
    phaseId = 'ovulation';
  } else {
    phaseId = 'luteal';
  }

  return {
    dayOfCycle,
    cycleLength,
    periodLength,
    daysUntilNextPeriod,
    progress: dayOfCycle / cycleLength,
    phase: CYCLE_PHASES[phaseId],
    ovulationDay,
  };
}
