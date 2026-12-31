import type { CycleConfig, CycleSymptomId, Locale } from '../types/nexo';
import { diffDaysLocal, formatLocalISO, parseLocalDate } from './dates';
import { calculateCycleStatus, getSymptomMeta } from './cycle';

export interface PersonalSymptomAlert {
  symptomId: CycleSymptomId;
  matchCount: number;
  totalCycles: number;
  message: string;
}

export interface SmartCycleCoach {
  weightedCycleLength: number;
  confidenceDays: number;
  lengthTrend: 'stable' | 'lengthening' | 'shortening' | 'insufficient';
  personalSymptomAlerts: PersonalSymptomAlert[];
  dailyCoachForHer: string[];
  dailyCoachForPartner: string[];
  wellnessTrend30d?: {
    topSymptoms: Array<{ id: CycleSymptomId; count: number }>;
    summary: string;
  };
}

/**
 * Motor local de Inteligencia Adaptativa para el módulo de Ciclo y Bienestar.
 * Calcula media ponderada por ciclos recientes, detecta patrones personales pre-regla
 * (correlación de síntomas 1-4 días antes de cada inicio registrado) y genera guía
 * personalizada tanto para ella como para él respetando los ajustes de privacidad.
 */
export function computeSmartCycleCoach(
  config: CycleConfig,
  locale: Locale,
  referenceDate: Date = new Date()
): SmartCycleCoach {
  const isEn = locale === 'en';
  const stage = config.stage ?? 'regular';
  const status = calculateCycleStatus(config, referenceDate);
  const todayISO = formatLocalISO(referenceDate);
  const dailyLogs = config.dailyLogs ?? {};

  // 1. Duración ponderada dando más peso a los ciclos más recientes (1x, 1.35x, 1.7x...)
  const sortedHist = [...(config.periodHistory ?? [])].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
  const validLengths: number[] = [];
  for (let i = 1; i < sortedHist.length; i++) {
    const diff = diffDaysLocal(
      parseLocalDate(sortedHist[i].startDate),
      parseLocalDate(sortedHist[i - 1].startDate)
    );
    if (diff >= 18 && diff <= 60) validLengths.push(diff);
  }

  let weightedCycleLength = config.cycleLength || 28;
  let confidenceDays = 3;
  let lengthTrend: SmartCycleCoach['lengthTrend'] = 'insufficient';

  if (validLengths.length >= 2) {
    const recent = validLengths.slice(-6);
    let weightedSum = 0;
    let weightTotal = 0;
    recent.forEach((len, idx) => {
      const w = 1 + idx * 0.35;
      weightedSum += len * w;
      weightTotal += w;
    });
    weightedCycleLength = Math.round(weightedSum / weightTotal);
    const minL = Math.min(...recent);
    const maxL = Math.max(...recent);
    confidenceDays = Math.max(1, Math.min(7, Math.ceil((maxL - minL) / 2)));

    if (recent.length >= 4) {
      const half = Math.floor(recent.length / 2);
      const oldAvg = recent.slice(0, half).reduce((a, b) => a + b, 0) / half;
      const newAvg = recent.slice(half).reduce((a, b) => a + b, 0) / (recent.length - half);
      if (newAvg - oldAvg >= 2) lengthTrend = 'lengthening';
      else if (oldAvg - newAvg >= 2) lengthTrend = 'shortening';
      else lengthTrend = 'stable';
    } else {
      lengthTrend = 'stable';
    }
  }

  // 2. Correlación de síntomas personales en ventana pre-regla (1..4 días antes de cada inicio)
  const personalSymptomAlerts: PersonalSymptomAlert[] = [];
  if (stage === 'regular' && sortedHist.length >= 2) {
    const symCounts = new Map<CycleSymptomId, number>();
    const totalCycles = sortedHist.length;
    for (const period of sortedHist) {
      const pStart = parseLocalDate(period.startDate);
      const seenThisCycle = new Set<CycleSymptomId>();
      for (let d = 1; d <= 4; d++) {
        const dt = new Date(pStart.getFullYear(), pStart.getMonth(), pStart.getDate() - d);
        const iso = formatLocalISO(dt);
        for (const sym of dailyLogs[iso]?.symptoms ?? []) {
          seenThisCycle.add(sym);
        }
      }
      for (const sym of seenThisCycle) {
        symCounts.set(sym, (symCounts.get(sym) ?? 0) + 1);
      }
    }

    const sortedMatches = Array.from(symCounts.entries())
      .filter(([, count]) => count >= 2 && count / totalCycles >= 0.5)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2);

    for (const [symId, count] of sortedMatches) {
      const label = getSymptomMeta(symId).labels[locale];
      const inWindow = status.daysUntilNextPeriod <= 5 && status.daysUntilNextPeriod >= 0;
      personalSymptomAlerts.push({
        symptomId: symId,
        matchCount: count,
        totalCycles,
        message: inWindow
          ? isEn
            ? `In ${count}/${totalCycles} cycles you logged ${label} 1–4d before your period — good time for extra rest.`
            : `En ${count} de ${totalCycles} ciclos registraste «${label}» 1–4 días antes de la regla — buen momento para cuidarte extra.`
          : isEn
            ? `Personal pattern: ${label} appears before ${count}/${totalCycles} cycles.`
            : `Patrón propio: «${label}» suele aparecer antes de la regla (${count}/${totalCycles} ciclos).`,
      });
    }
  }

  // 3. Tendencia de bienestar de los últimos 30 días (ideal para perimenopausia / menopausia / pausado)
  const thirtyDaysAgoISO = formatLocalISO(
    new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - 29)
  );
  const sym30 = new Map<CycleSymptomId, number>();
  for (const [iso, log] of Object.entries(dailyLogs)) {
    if (iso < thirtyDaysAgoISO || iso > todayISO) continue;
    for (const sym of log?.symptoms ?? []) {
      sym30.set(sym, (sym30.get(sym) ?? 0) + 1);
    }
  }
  const top30 = Array.from(sym30.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, count]) => ({ id, count }));

  const wellnessTrend30d =
    top30.length > 0
      ? {
          topSymptoms: top30,
          summary: isEn
            ? `Last 30 days: most frequent signal is ${getSymptomMeta(top30[0].id).labels[locale]} (${top30[0].count}x).`
            : `Últimos 30 días: lo más frecuente ha sido «${getSymptomMeta(top30[0].id).labels[locale]}» (${top30[0].count} días).`,
        }
      : undefined;

  // 4. Consejos diarios adaptativos (para ella y para él)
  const rawTodaySyms = dailyLogs[todayISO]?.symptoms ?? [];
  const sharedTodaySyms = config.privacy.shareSymptoms ? rawTodaySyms : [];
  const dailyCoachForHer: string[] = [];
  const dailyCoachForPartner: string[] = [];

  if (stage === 'menopause' || stage === 'perimenopause') {
    dailyCoachForHer.push(
      isEn
        ? 'Tracking sleep, heat flashes, and energy helps spot what triggers rough nights.'
        : 'Registrar sueño, sofocos y energía ayuda a detectar patrones y llevar un resumen claro a consulta.'
    );
    dailyCoachForPartner.push(
      isEn
        ? 'Small comfort gestures (cool room, water, unhurried evening) make a huge difference.'
        : 'Los pequeños gestos de confort (ambiente fresco, agua fría, tarde tranquila) ayudan muchísimo.'
    );
  } else if (stage === 'paused') {
    dailyCoachForHer.push(
      isEn
        ? 'No automatic countdowns right now — log symptoms or medical notes whenever you feel like it.'
        : 'Seguimiento tranquilo sin cuentas atrás — guarda síntomas o notas médicas cuando te apetezca.'
    );
    dailyCoachForPartner.push(
      isEn
        ? 'Proactively take one small chore off her plate today without waiting to be asked.'
        : 'Adelántate hoy con un pendiente pequeño de casa sin esperar a que te lo pida.'
    );
  } else {
    if (status.phase.id === 'menstrual') {
      dailyCoachForHer.push(
        isEn
          ? 'Rest and warmth first. Iron-rich meals and hydration help replenish energy.'
          : 'Prioriza descanso y calor suave; hidratación y comidas ricas en hierro te ayudarán a recuperar energía.'
      );
      dailyCoachForPartner.push(
        isEn
          ? 'Today is a low-energy phase — cozy dinner, warmth, and handling errands are gold.'
          : 'Fase de energía baja: una cena rica, calma y encargarte de los recados valen oro hoy.'
      );
    } else if (status.phase.id === 'follicular') {
      dailyCoachForHer.push(
        isEn
          ? `Estimated energy rising (~±${confidenceDays}d window accuracy). Great days to plan workouts or projects.`
          : `Energía en subida (precisión ±${confidenceDays} días). Días ideales para proyectos, deporte o salir.`
      );
      dailyCoachForPartner.push(
        isEn
          ? 'Energy is climbing — awesome day to propose a fun outing or shared plan.'
          : 'La energía sube: buen día para proponer un plan nuevo, una salida o avanzar juntos en un proyecto.'
      );
    } else if (status.phase.id === 'ovulation') {
      dailyCoachForHer.push(
        isEn
          ? 'Peak energy & social window. Notice how your body feels and stay well hydrated.'
          : 'Pico de energía y claridad mental. Aprovecha para conversaciones importantes o planes que te ilusionen.'
      );
      dailyCoachForPartner.push(
        isEn
          ? 'Brightest phase of the cycle — great moment for a special date night together.'
          : 'Mejor momento de energía del ciclo: ideal para una cita especial o dedicaros tiempo de calidad.'
      );
    } else {
      dailyCoachForHer.push(
        isEn
          ? 'Luteal wind-down: protect sleep, cut excess caffeine, and keep tasks realistic.'
          : 'Fase lútea: protege el descanso, baja cafeína si te activa y sé flexible con tu lista de pendientes.'
      );
      dailyCoachForPartner.push(
        isEn
          ? 'Listen with patience today and avoid stacking stressful errands in the evening.'
          : 'Escucha con calma hoy y evita sobrecargar la tarde con tareas o conversaciones pesadas.'
      );
    }
  }

  if (rawTodaySyms.includes('colicos')) {
    dailyCoachForHer.push(
      isEn
        ? 'Cramps logged today: heat pad, magnesium, or gentle stretching can help ease discomfort.'
        : 'Cólicos hoy: calor local, infusión caliente o estiramientos suaves suelen aliviar bastante.'
    );
  }
  if (rawTodaySyms.includes('fatiga') || rawTodaySyms.includes('insomnio')) {
    dailyCoachForHer.push(
      isEn
        ? 'Low rest logged: aim for 30 min earlier bedtime tonight.'
        : 'Descanso bajo hoy: intenta adelantar 30 min la hora de dormir esta noche.'
    );
  }
  if (sharedTodaySyms.includes('colicos') || sharedTodaySyms.includes('dolor_cabeza')) {
    dailyCoachForPartner.push(
      isEn
        ? 'She logged discomfort today — check in softly and keep the evening calm.'
        : 'Hoy registró molestia física: pregúntale qué necesita y mantén la tarde tranquila.'
    );
  }
  if (sharedTodaySyms.includes('fatiga') || sharedTodaySyms.includes('insomnio')) {
    dailyCoachForPartner.push(
      isEn
        ? 'She is low on rest today — offer to handle dinner or bedtime chores.'
        : 'Hoy anda justa de descanso: ofrécete a llevar la cena o recoger para que desconecte antes.'
    );
  }

  if (lengthTrend === 'lengthening' && stage === 'regular') {
    dailyCoachForHer.push(
      isEn
        ? 'Your recent cycles have been slightly longer — Nexo adjusted your estimate automatically.'
        : 'Tus últimos ciclos se han alargado ligeramente — Nexo ajustó la estimación automáticamente.'
    );
  } else if (lengthTrend === 'shortening' && stage === 'regular') {
    dailyCoachForHer.push(
      isEn
        ? 'Your recent cycles have been slightly shorter — estimate updated with recent weights.'
        : 'Tus últimos ciclos han sido algo más cortos — predicción recalibrada con mayor peso reciente.'
    );
  }

  return {
    weightedCycleLength,
    confidenceDays,
    lengthTrend,
    personalSymptomAlerts,
    dailyCoachForHer: dailyCoachForHer.slice(0, 3),
    dailyCoachForPartner: dailyCoachForPartner.slice(0, 3),
    wellnessTrend30d,
  };
}
