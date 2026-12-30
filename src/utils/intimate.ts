import type {
  CyclePhaseId,
  CycleStage,
  CycleSymptomId,
  IntimateConfig,
  IntimateDesireLevel,
  IntimateTone,
  Locale,
} from '../types/nexo';

export const DEFAULT_INTIMATE_CONFIG: IntimateConfig = {
  enabled: false,
  tone: 'sensual',
  discreetMode: true,
  shareSignal: true,
};

export interface IntimateToneMeta {
  id: IntimateTone;
  emoji: string;
  label: Record<Locale, string>;
  hint: Record<Locale, string>;
}

export const INTIMATE_TONE_META: Record<IntimateTone, IntimateToneMeta> = {
  soft: {
    id: 'soft',
    emoji: '🌿',
    label: { 'es-VE': 'Suave', 'es-ES': 'Suave', en: 'Soft' },
    hint: {
      'es-VE': 'Conexión emocional, mimos y ambiente.',
      'es-ES': 'Conexión emocional, mimos y ambiente.',
      en: 'Emotional warmth, cuddles and mood.',
    },
  },
  sensual: {
    id: 'sensual',
    emoji: '✨',
    label: { 'es-VE': 'Sensual', 'es-ES': 'Sensual', en: 'Sensual' },
    hint: {
      'es-VE': 'Equilibrio entre cercanía, juego previo e iniciativa.',
      'es-ES': 'Equilibrio entre cercanía, juego previo e iniciativa.',
      en: 'Balanced closeness, foreplay and initiative.',
    },
  },
  bold: {
    id: 'bold',
    emoji: '🔥',
    label: { 'es-VE': 'Atrevido', 'es-ES': 'Atrevido', en: 'Bold' },
    hint: {
      'es-VE': 'Propuestas más directas y variadas en días con chispa.',
      'es-ES': 'Propuestas más directas y variadas en días con chispa.',
      en: 'Direct, playful ideas on high-energy days.',
    },
  },
};

export interface DesireLevelMeta {
  id: IntimateDesireLevel;
  emoji: string;
  label: Record<Locale, string>;
  partnerLabel: Record<Locale, string>;
  badgeClass: string;
}

export const DESIRE_LEVEL_META: Record<IntimateDesireLevel, DesireLevelMeta> = {
  rest: {
    id: 'rest',
    emoji: '🌙',
    label: {
      'es-VE': 'Hoy prefiero descansar',
      'es-ES': 'Hoy prefiero descansar',
      en: 'Prefer to rest today',
    },
    partnerLabel: {
      'es-VE': 'Hoy prefiere descansar',
      'es-ES': 'Hoy prefiere descansar',
      en: 'Prefers to rest today',
    },
    badgeClass: 'bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-night-muted border-line dark:border-night-line',
  },
  cuddles: {
    id: 'cuddles',
    emoji: '🫧',
    label: {
      'es-VE': 'Solo mimos / calma',
      'es-ES': 'Solo mimos / calma',
      en: 'Just cuddles / calm',
    },
    partnerLabel: {
      'es-VE': 'Busca mimos y calma',
      'es-ES': 'Busca mimos y calma',
      en: 'In the mood for cuddles & calm',
    },
    badgeClass: 'bg-sky-soft dark:bg-sky/20 text-sky dark:text-sky-light border-sky/30',
  },
  open: {
    id: 'open',
    emoji: '✨',
    label: {
      'es-VE': 'Abierta si fluye',
      'es-ES': 'Abierta si fluye',
      en: 'Open if it flows',
    },
    partnerLabel: {
      'es-VE': 'Abierta si fluye',
      'es-ES': 'Abierta si fluye',
      en: 'Open if it flows',
    },
    badgeClass: 'bg-amber-soft dark:bg-amber/20 text-[#9E6B18] dark:text-[#F2C97D] border-amber/30',
  },
  high: {
    id: 'high',
    emoji: '🔥',
    label: {
      'es-VE': 'Con ganas hoy',
      'es-ES': 'Con ganas hoy',
      en: 'Feeling the spark today',
    },
    partnerLabel: {
      'es-VE': 'Con ganas hoy',
      'es-ES': 'Con ganas hoy',
      en: 'Feeling the spark today',
    },
    badgeClass: 'bg-rose-soft dark:bg-rose/20 text-rose dark:text-rose-light border-rose/30',
  },
};

export const DESIRE_LEVEL_ORDER: IntimateDesireLevel[] = ['rest', 'cuddles', 'open', 'high'];

export interface IntimateDailyGuidance {
  headline: string;
  hormoneContext: string;
  herTip: string;
  partnerTip: string;
  ideas: [string, string];
  avoidTip: string;
  symptomNote?: string;
  fertileNotice?: string;
  overriddenBySignal: boolean;
}

function getSymptomNote(symptoms: CycleSymptomId[], isEn: boolean): string | undefined {
  if (symptoms.includes('sequedad')) {
    return isEn
      ? 'You logged dryness: take extra time for preparation and prioritize gentle comfort or a suitable lubricant.'
      : 'Hoy marcaste sequedad: dad más tiempo al ritmo previo y priorizad confort y un buen lubricante.';
  }
  if (symptoms.includes('colicos')) {
    return isEn
      ? 'Cramps logged: warmth, lower-back massage, and zero pressure usually feel best right now.'
      : 'Hay cólicos hoy: el calor local, un masaje lumbar y cero prisa suelen sentar mejor ahora.';
  }
  if (symptoms.includes('dolor_cabeza')) {
    return isEn
      ? 'Headache logged: dim light, quiet company, and gentle touch go a long way.'
      : 'Hay dolor de cabeza hoy: luz tenue, silencio y cercanía tranquila ayudan mucho más.';
  }
  if (symptoms.includes('sofocos')) {
    return isEn
      ? 'Hot flashes logged: keep the room cool and breathable with light, relaxed pacing.'
      : 'Hay sofocos hoy: mejor ambiente fresco, ropa ligera y un ritmo pausado.';
  }
  if (symptoms.includes('fatiga')) {
    return isEn
      ? 'Fatigue logged: short, comforting affection beats anything intense tonight.'
      : 'Hoy hay fatiga: los gestos suaves y el descanso compartido ganan a cualquier plan intenso.';
  }
  return undefined;
}

function buildIdeasForTone(
  phaseId: CyclePhaseId,
  tone: IntimateTone,
  isEn: boolean
): [string, string] {
  if (phaseId === 'menstrual') {
    if (tone === 'bold') {
      return isEn
        ? ['Warm shower together with zero expectations', 'Slow skin-to-skin massage while staying cozy']
        : ['Ducha caliente juntos sin prisas ni guion', 'Masaje lento piel con piel en cama con manta'];
    }
    return isEn
      ? ['Lower-back massage with a warm towel or heating pad', 'Phone-free cuddling and her favorite show']
      : ['Masaje lumbar suave con calor local', 'Abrazos largos sin móvil y peli o serie tranquila'];
  }
  if (phaseId === 'follicular') {
    if (tone === 'soft') {
      return isEn
        ? ['Surprise evening walk followed by tea at home', 'Share three things you admire about each other']
        : ['Paseo al atardecer y cerrar la noche con calma', 'Deciros un detalle genuino que os gusta del otro'];
    }
    if (tone === 'bold') {
      return isEn
        ? ['Break routine: switch room, lighting, or music', 'Send a playful midday hint for tonight']
        : ['Cambiar la rutina: distinta música, luz o lugar', 'Mandar un mensaje cómplice a mitad del día'];
    }
    return isEn
      ? ['Candlelight dinner or drinks before heading in', 'Take the lead with slow, unhurried foreplay']
      : ['Cena o copa tranquila antes de ir a dormir', 'Tomar iniciativa con un juego previo sin prisas'];
  }
  if (phaseId === 'ovulation') {
    if (tone === 'soft') {
      return isEn
        ? ['Dedicated phone-free date night with music', 'Extended slow dancing or close embrace in the living room']
        : ['Noche de cita sin pantallas ni interrupciones', 'Tiempo extra piel con piel, miradas y música suave'];
    }
    if (tone === 'bold') {
      return isEn
        ? ['Try something new you both hinted at before', 'Start earlier than usual while energy is high']
        : ['Probar una idea nueva que os dé curiosidad a los dos', 'Aprovechar el pico de energía sin esperar a última hora'];
    }
    return isEn
      ? ['Plan a thoughtful evening: scent, playlist, zero distractions', 'Compliment her genuinely and take unhurried initiative']
      : ['Preparar ambiente cuidado: aroma, música y cero distracciones', 'Elogiarla de verdad y llevar iniciativa relajada'];
  }
  // luteal
  if (tone === 'soft') {
    return isEn
      ? ['Comfort snack + warm blanket + gentle neck massage', 'Ask: "Do you want to unwind quietly or talk?"']
      : ['Manta, algo rico y masaje suave en cuello/hombros', 'Preguntar si hoy le apetece hablar o desconectar'];
  }
  if (tone === 'bold') {
    return isEn
      ? ['Slow, attentive build-up focused completely on comfort', 'Warm oil massage keeping lights low and pace unhurried']
      : ['Ritmo lento y atento priorizando que se sienta cómoda', 'Masaje con aceite tibio y luz baja sin prisas'];
  }
  return isEn
    ? ['Build closeness with calm words before physical initiative', 'Cozy evening with soft lighting and unhurried touch']
    : ['Empezar con cercanía emocional y calma antes que prisa', 'Noche acogedora con luz cálida y contacto relajado'];
}

export function getIntimateDailyGuidance(params: {
  stage: CycleStage;
  phaseId: CyclePhaseId;
  tone: IntimateTone;
  desireLevel?: IntimateDesireLevel;
  todaySymptoms: CycleSymptomId[];
  locale: Locale;
}): IntimateDailyGuidance {
  const { stage, phaseId, tone, desireLevel, todaySymptoms, locale } = params;
  const isEn = locale === 'en';
  const symptomNote = getSymptomNote(todaySymptoms, isEn);

  const fertileNotice =
    stage === 'regular' && phaseId === 'ovulation'
      ? isEn
        ? 'Estimated fertile window is for wellness & connection only — not a contraceptive method.'
        : 'La ventana fértil estimada es solo orientativa para bienestar y conexión; no sustituye ningún método anticonceptivo.'
      : undefined;

  // Prioridad absoluta a la señal manual del día cuando pide calma o descanso
  if (desireLevel === 'rest') {
    return {
      headline: isEn ? 'Rest & zero pressure today' : 'Descanso y cero presión hoy',
      hormoneContext: isEn
        ? 'Today’s personal signal takes priority over any cycle phase estimate.'
        : 'La señal de hoy manda sobre cualquier estimación hormonal.',
      herTip: isEn
        ? 'Protect your energy without guilt — resting together is still closeness.'
        : 'Cuida tu energía sin culpa: descansar acompañados también es cercanía.',
      partnerTip: isEn
        ? 'Respect her need to recharge: handle small chores, offer warmth, and skip sexual pressure tonight.'
        : 'Acompaña su descanso: alivia tareas, ofrece cariño sencillo y deja cero presión esta noche.',
      ideas: isEn
        ? ['Prepare tea or water and let her unwind early', 'Quiet hug or short shoulder rub with no expectations']
        : ['Preparar una infusión o agua y facilitar que descanse pronto', 'Un abrazo tranquilo o masaje breve sin expectativas'],
      avoidTip: isEn
        ? 'Avoid insisting or taking low energy personally.'
        : 'Evita insistir o tomarte el cansancio como algo personal.',
      symptomNote,
      fertileNotice,
      overriddenBySignal: true,
    };
  }

  if (desireLevel === 'cuddles') {
    return {
      headline: isEn ? 'Soft closeness & cuddles' : 'Mimos y cercanía suave',
      hormoneContext: isEn
        ? 'Today’s signal invites warm affection without rushing into anything more.'
        : 'Hoy apetece afecto cercano y tranquilo, sin necesidad de ir más allá.',
      herTip: isEn
        ? 'Ask for the kind of touch that feels soothing right now (hug, back rub, holding hands).'
        : 'Pide el tipo de contacto que te relaje hoy (abrazo, caricias en la espalda o sofá juntos).',
      partnerTip: isEn
        ? 'Lean fully into affection: long hugs, soft touch, and genuine listening build trust.'
        : 'Disfruta del afecto sin prisa: abrazos largos, caricias y escucha tranquila suman muchísimo.',
      ideas: isEn
        ? ['Sofa cuddle session with zero phones', 'Gentle scalp, neck, or foot massage']
        : ['Tarde o noche de sofá y abrazos sin móviles', 'Masaje suave en cabeza, cuello o pies'],
      avoidTip: isEn
        ? 'Avoid escalating the pace unless she clearly signals it.'
        : 'Evita acelerar el ritmo si ella no da señal clara.',
      symptomNote,
      fertileNotice,
      overriddenBySignal: true,
    };
  }

  // Etapas sin predicción clásica de ovulación
  if (stage === 'perimenopause' || stage === 'menopause') {
    const isMeno = stage === 'menopause';
    return {
      headline: isEn ? 'Connection guided by comfort & mood' : 'Conexión guiada por bienestar y calma',
      hormoneContext: isEn
        ? isMeno
          ? 'During menopause, desire responds more to rest, emotional safety, and physical comfort than calendar days.'
          : 'Hormonal fluctuations in perimenopause can shift energy unexpectedly — listening to today’s body matters most.'
        : isMeno
        ? 'En menopausia, el deseo responde más al descanso, la conexión emocional y el confort que a días del calendario.'
        : 'En perimenopausia la energía puede variar sin aviso: escuchar cómo está el cuerpo hoy es la mejor guía.',
      herTip: isEn
        ? 'Slow warm-up and honest communication about comfort make closeness much more enjoyable.'
        : 'Un ritmo previo más largo y decir con naturalidad qué te resulta cómodo marca la diferencia.',
      partnerTip: isEn
        ? 'Prioritize ambiance, patience, emotional closeness, and comfort details over speed.'
        : 'Prioriza ambiente, paciencia, cercanía emocional y confort físico por encima de las prisas.',
      ideas:
        tone === 'bold'
          ? isEn
            ? ['Plan an unhurried date with a fresh room and mood lighting', 'Check in openly about new things that feel exciting now']
            : ['Cita sin prisas con ambiente fresco y luz cuidada', 'Hablar con complicidad de lo que os apetece explorar ahora']
          : isEn
          ? ['Long affectionate warm-up focused purely on relaxation', 'Create a calm evening with massage and zero rush']
          : ['Juego previo largo centrado en relajar y disfrutar', 'Noche tranquila con masaje y cero reloj'],
      avoidTip: isEn
        ? 'Avoid rushing or assuming desire works the same way every week.'
        : 'Evita las prisas o suponer que el deseo sigue un calendario rígido.',
      symptomNote,
      overriddenBySignal: false,
    };
  }

  if (stage === 'paused') {
    return {
      headline: isEn ? 'Gentle reconnection at your own pace' : 'Reconexión tranquila a vuestro ritmo',
      hormoneContext: isEn
        ? 'Cycle tracking is paused (pregnancy, postpartum, or other stage), so tips follow comfort and affection.'
        : 'El ciclo está en pausa (embarazo, postparto u otra etapa); los consejos siguen el confort y el afecto.',
      herTip: isEn
        ? 'Honor what feels physically good today — affection can take many gentle forms.'
        : 'Escucha lo que te sienta bien físicamente hoy; la intimidad tiene muchas formas suaves.',
      partnerTip: isEn
        ? 'Offer presence, relief from mental load, and tender closeness without expecting anything specific.'
        : 'Ofrece presencia, ayuda práctica y cercanía tierna sin dar nada por hecho.',
      ideas: isEn
        ? ['Unhurried cuddling and talking about how you both feel', 'Gentle massage tailored to whatever feels tense today']
        : ['Abrazos sin prisa y conversación tranquila de cómo estáis', 'Masaje suave adaptado a las zonas que necesiten alivio'],
      avoidTip: isEn
        ? 'Avoid rushing expectations during a changing stage.'
        : 'Evita presionar ritmos en una etapa de cambio.',
      symptomNote,
      overriddenBySignal: false,
    };
  }

  // Etapa regular: matriz fase × tono
  const byPhase: Record<
    CyclePhaseId,
    {
      headline: Record<'es' | 'en', string>;
      hormoneContext: Record<'es' | 'en', string>;
      herTip: Record<'es' | 'en', string>;
      partnerTip: Record<'es' | 'en', string>;
      avoidTip: Record<'es' | 'en', string>;
    }
  > = {
    menstrual: {
      headline: { es: 'Calma, abrigo y tacto suave', en: 'Warmth, calm & gentle touch' },
      hormoneContext: {
        es: 'Estrógenos y progesterona bajos: es normal buscar confort, calma y menos exigencia física.',
        en: 'Estrogen and progesterone are low: seeking comfort, warmth, and a gentler pace is completely normal.',
      },
      herTip: {
        es: 'Prioriza calor y comodidad; si te apetece cercanía suave o intimidad relajada, todo vale sin prisa.',
        en: 'Prioritize warmth and comfort; whether you want quiet rest or soft closeness, go at your own pace.',
      },
      partnerTip: {
        es: 'Cero presión: un masaje lumbar, abrazos largos y aliviar tareas hablan más que mil palabras.',
        en: 'Zero pressure: lower-back massage, long hugs, and taking chores off her plate say everything.',
      },
      avoidTip: {
        es: 'Evita insistir si hay fatiga o molestia física.',
        en: 'Avoid pushing if cramps or fatigue are present.',
      },
    },
    follicular: {
      headline: { es: 'Energía en subida y ganas de renovar', en: 'Rising energy & fresh curiosity' },
      hormoneContext: {
        es: 'Estrógenos en ascenso: suelen subir la vitalidad, el buen humor y la curiosidad por reconectar.',
        en: 'Rising estrogen often brings brighter mood, energy, and openness to reconnect.',
      },
      herTip: {
        es: 'Buen momento para retomar citas a solas o proponer un detalle que os saque de la rutina.',
        en: 'Great window for solo date time or suggesting a fresh spark outside routine.',
      },
      partnerTip: {
        es: 'Buena fase para tomar iniciativa ligera y proponer un plan distinto o una noche especial.',
        en: 'Great phase to take light initiative with a fresh plan or thoughtful evening.',
      },
      avoidTip: {
        es: 'Evita dejar toda la semana en piloto automático.',
        en: 'Avoid letting the whole week slip by on autopilot.',
      },
    },
    ovulation: {
      headline: { es: 'Ventana de mayor chispa y conexión', en: 'Peak spark & connection window' },
      hormoneContext: {
        es: 'Pico de estrógenos, LH y ligero repunte de testosterona: suele coincidir con más confianza y receptividad.',
        en: 'Estrogen, LH, and a slight testosterone bump often align with higher confidence and desire.',
      },
      herTip: {
        es: 'Disfruta la energía y la complicidad; reserva un rato sin pantallas para vosotros dos.',
        en: 'Enjoy the spark and closeness; carve out phone-free time just for you two.',
      },
      partnerTip: {
        es: 'Ventana ideal para elogios genuinos, buena ambientación, juego previo cuidado e iniciativa clara.',
        en: 'Ideal window for genuine compliments, mood setting, attentive foreplay, and clear initiative.',
      },
      avoidTip: {
        es: 'Evita prisas o distracciones con el móvil en vuestro rato.',
        en: 'Avoid rushing or letting phones interrupt your time.',
      },
    },
    luteal: {
      headline: { es: 'Cercanía lenta y seguridad emocional', en: 'Slow closeness & emotional safety' },
      hormoneContext: {
        es: 'Progesterona alta y posterior bajada: puede haber más sensibilidad emocional o necesidad de mimo.',
        en: 'High then dropping progesterone can bring extra sensitivity or need for reassurance.',
      },
      herTip: {
        es: 'Escucha tu ritmo sin exigirte; una intimidad más pausada y segura suele sentar mucho mejor.',
        en: 'Honor your pace without forcing anything; slower, reassuring closeness usually feels best.',
      },
      partnerTip: {
        es: 'Construye conexión emocional y calma primero; la paciencia y la ternura abren la puerta.',
        en: 'Lead with emotional closeness and calm first — patience and warmth make all the difference.',
      },
      avoidTip: {
        es: 'Evita ironías sobre el periodo o acelerar el momento.',
        en: 'Avoid joking about PMS or rushing the mood.',
      },
    },
  };

  const lang = isEn ? 'en' : 'es';
  const entry = byPhase[phaseId];

  const signalBoost =
    desireLevel === 'high'
      ? isEn
        ? ' (confirmed: feeling the spark today!)'
        : ' (confirmado: ¡con ganas hoy!)'
      : '';

  return {
    headline: `${entry.headline[lang]}${signalBoost}`,
    hormoneContext: entry.hormoneContext[lang],
    herTip: entry.herTip[lang],
    partnerTip: entry.partnerTip[lang],
    ideas: buildIdeasForTone(phaseId, tone, isEn),
    avoidTip: entry.avoidTip[lang],
    symptomNote,
    fertileNotice,
    overriddenBySignal: false,
  };
}
