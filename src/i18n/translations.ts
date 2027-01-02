import type {
  BucketCategory,
  CyclePhaseId,
  ExpenseCategory,
  Locale,
  MainTab,
  MatchCategory,
  MoodId,
  ShoppingCategory,
} from '../types/nexo';

export const LOCALE_OPTIONS: { id: Locale; label: string; flag: string; short: string }[] = [
  { id: 'es-VE', label: 'Español (Venezuela)', flag: '🇻🇪', short: 'VE' },
  { id: 'es-ES', label: 'Español (España)', flag: '🇪🇸', short: 'ES' },
  { id: 'en', label: 'English', flag: '🇺🇸', short: 'EN' },
];

export interface TranslationPack {
  dateLocale: string;
  nav: Record<MainTab, string>;
  header: Record<MainTab, { title: string; subtitle: string }>;
  viewRolePrefix: string;
  roleA: string;
  roleB: string;
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    close: string;
    all: string;
    copy: string;
    copied: string;
    optional: string;
    confirm: string;
  };
  auth: {
    tagline: string;
    betaBadge: string;
    loginTab: string;
    createAdminTab: string;
    joinCodeTab: string;
    emailOrPhone: string;
    emailOrPhonePlaceholder: string;
    password: string;
    passwordPlaceholder: string;
    nameLabel: string;
    namePlaceholder: string;
    householdLabel: string;
    householdPlaceholder: string;
    inviteCodeLabel: string;
    inviteCodePlaceholder: string;
    loginBtn: string;
    createAdminBtn: string;
    joinBtn: string;
    demoBtn: string;
    demoHint: string;
    errInvalidId: string;
    errShortPass: string;
    errWrongCreds: string;
    errBadCode: string;
    errNameRequired: string;
    localBetaNote: string;
    adminBadge: string;
    onboardingTitle: string;
    onboardingSubtitle: string;
    onboardingSkip: string;
    onboardingFinish: string;
    onboardingNext: string;
  };
  inicio: {
    morning: string;
    afternoon: string;
    evening: string;
    subtitle: string;
    moodTitle: string;
    changeMyMood: string;
    noNoteMe: string;
    noNotePartner: string;
    moodModalTitle: string;
    moodModalSub: string;
    noteLabel: string;
    notePlaceholder: string;
    saveMood: string;
    cycleTitle: string;
    cycleAdjust: string;
    dayLabel: string;
    ofLabel: string;
    nextPeriodPrefix: string;
    daysWord: string;
    translatorPrefix: string;
    ownerHint: string;
    startedToday: string;
    cartCardSingular: string;
    cartCardPlural: string;
    noDatesTitle: string;
    noDatesSub: string;
    questionCardTitle: string;
    questionCardSub: string;
    answerBtn: string;
    anotherQuestion: string;
    remindersLabel: string;
    triviaSoonTag: string;
    inviteBannerTitle: string;
    inviteBannerSub: string;
  };
  casa: {
    tabCompra: string;
    tabFinanzas: string;
    searchPlaceholder: string;
    quickAddTitle: string;
    quickAddSub: string;
    toBuy: string;
    tapToCheck: string;
    pantry: string;
    tapToAdd: string;
    allCheckedTitle: string;
    allCheckedSub: string;
    noPantryFilter: string;
    newProductTitle: string;
    newProductSub: string;
    editProductTitle: string;
    editProductSub: string;
    nameLabel: string;
    noteQtyLabel: string;
    noteQtyPlaceholder: string;
    categoryLabel: string;
    iconLabel: string;
    autoIconBadge: string;
    autoIconHint: string;
    addToListBtn: string;
    saveChangesBtn: string;
    balanceTitle: string;
    owesWord: string;
    settledTitle: string;
    settledSub: string;
    monthTotal: string;
    addExpenseBtn: string;
    settleBtn: string;
    allMonths: string;
    movementOne: string;
    movementMany: string;
    noExpensesTitle: string;
    noExpensesSub: string;
    newExpenseTitle: string;
    editExpenseTitle: string;
    expenseSub: string;
    conceptLabel: string;
    conceptPlaceholder: string;
    amountLabel: string;
    dateLabel: string;
    whoPaidLabel: string;
    splitLabel: string;
    splitEqual: string;
    splitEqualSub: string;
    splitPropSub: string;
    splitOtherSub: string;
    saveExpenseBtn: string;
    settleTitle: string;
    settleSub: string;
    confirmSettleBtn: string;
    settlementWord: string;
    paidByPrefix: string;
  };
  planes: {
    tabFechas: string;
    tabProyectos: string;
    tabBucket: string;
    addDateBtn: string;
    noDatesTitle: string;
    noDatesSub: string;
    yearly: string;
    addToCalendar: string;
    googleCalendar: string;
    appleIcsCalendar: string;
    calendarAddedToast: string;
    pending: string;
    completed: string;
    noPendingBucket: string;
    noCompletedBucket: string;
    byPrefix: string;
    newDateTitle: string;
    editDateTitle: string;
    titleLabel: string;
    typeLabel: string;
    repeatYearlyTitle: string;
    repeatYearlySub: string;
    newIdeaTitle: string;
    editIdeaTitle: string;
    ideaLabel: string;
    tagLabel: string;
    addToBucketBtn: string;
    completeTitle: string;
    whenDidYou: string;
    memoryLabel: string;
    memoryPlaceholder: string;
    saveMemoryBtn: string;
    today: string;
    tomorrow: string;
    inDays: string;
    agoDay: string;
    agoDays: string;
  };
  nosotros: {
    tabMatch: string;
    tabFavoritos: string;
    tabAjustes: string;
    votingAs: string;
    switchHint: string;
    likeStamp: string;
    passStamp: string;
    leftToVotePrefix: string;
    leftToVoteSuffix: string;
    allVotedTitle: string;
    allVotedSub: string;
    reviewBtn: string;
    newIdeaBtn: string;
    matchesHeading: string;
    matchesEmpty: string;
    mutualMatchSub: string;
    savedInList: string;
    saveToBucketBtn: string;
    matchModalTitle: string;
    matchModalSub: string;
    keepVoting: string;
    newProposalTitle: string;
    newProposalSub: string;
    proposalLabel: string;
    descLabel: string;
    profileCardTitle: string;
    clothing: string;
    shoes: string;
    deliveryOrder: string;
    allergiesPrefs: string;
    giftIdeasTitle: string;
    giftPlaceholder: string;
    noGiftsYet: string;
    answersSectionTitle: string;
    answersSectionSub: string;
    answerNewQuestion: string;
    noAnswersYet: string;
    darkModeTitle: string;
    darkModeOn: string;
    darkModeOff: string;
    languageTitle: string;
    languageSub: string;
    namesTitle: string;
    saveNamesBtn: string;
    splitTitle: string;
    splitNote: string;
    cycleSettingsTitle: string;
    cycleOwnerLabel: string;
    lastPeriodLabel: string;
    cycleLengthLabel: string;
    accountSectionTitle: string;
    inviteCodeCardTitle: string;
    inviteCodeHint: string;
    regenerateCodeBtn: string;
    shareInviteBtn: string;
    remindersTitle: string;
    remindersSub: string;
    enableBrowserNotif: string;
    logoutBtn: string;
    backupTitle: string;
    exportJson: string;
    importJson: string;
    resetDemo: string;
    resetConfirmTitle: string;
    resetConfirmSub: string;
    yesReset: string;
    localStorageNote: string;
  };
  moods: Record<MoodId, string>;
  shoppingCategories: Record<ShoppingCategory, string>;
  expenseCategories: Record<ExpenseCategory, string>;
  bucketCategories: Record<BucketCategory, string>;
  matchCategories: Record<MatchCategory, string>;
  cyclePhases: Record<
    CyclePhaseId,
    {
      label: string;
      energyLevel: string;
      personalSummary: string;
      partnerTipTitle: string;
      partnerTipBody: string;
      partnerIdeas: string[];
    }
  >;
}

const ES_VE: TranslationPack = {
  dateLocale: 'es-VE',
  nav: { inicio: 'Inicio', casa: 'Mercado', economia: 'Economía', planes: 'Planes', nosotros: 'Nosotros' },
  header: {
    inicio: { title: 'Nexo', subtitle: 'Nuestro día a día' },
    casa: { title: 'Mercado', subtitle: 'Lista inteligente y despensa' },
    economia: { title: 'Economía', subtitle: 'Fondo común, bolsillo e informes' },
    planes: { title: 'Planes', subtitle: 'Fechas clave e ideas' },
    nosotros: { title: 'Nosotros', subtitle: 'Conexión, gustos y ajustes' },
  },
  viewRolePrefix: 'Vista',
  roleA: 'Él',
  roleB: 'Ella',
  common: {
    save: 'Guardar',
    cancel: 'Cancelar',
    delete: 'Borrar',
    edit: 'Editar',
    add: 'Agregar',
    close: 'Cerrar',
    all: 'Todos',
    copy: 'Copiar',
    copied: 'Copiado',
    optional: 'opcional',
    confirm: 'Confirmar',
  },
  auth: {
    tagline: 'El espacio para ustedes dos: mercado, cuentas, planes y detalles.',
    betaBadge: 'Modo demo local',
    loginTab: 'Entrar',
    createAdminTab: 'Crear hogar',
    joinCodeTab: 'Tengo código',
    emailOrPhone: 'Correo electrónico',
    emailOrPhonePlaceholder: 'tu@correo.com',
    password: 'Contraseña',
    passwordPlaceholder: 'Mínimo 6 caracteres',
    nameLabel: 'Tu nombre',
    namePlaceholder: 'Ej: Carlos o María',
    householdLabel: 'Nombre del hogar (opcional)',
    householdPlaceholder: 'Ej: Nuestra casa',
    inviteCodeLabel: 'Código de invitación',
    inviteCodePlaceholder: 'Ej: NEXO-4K9M',
    loginBtn: 'Iniciar sesión',
    createAdminBtn: 'Crear cuenta Admin',
    joinBtn: 'Unirme con código',
    demoBtn: 'Explorar demo sin registrarme',
    demoHint: 'Prueba todo con datos venezolanos y alterna entre Él / Ella.',
    errInvalidId: 'Escribe un correo electrónico válido.',
    errShortPass: 'La contraseña debe tener al menos 6 caracteres.',
    errWrongCreds: 'No encontramos esa cuenta o la contraseña no coincide.',
    errBadCode: 'Ese código de invitación no coincide con ningún hogar disponible.',
    errNameRequired: 'Por favor escribe tu nombre.',
    localBetaNote: 'En modo beta local los datos se guardan en este dispositivo. Con Supabase conectado ambos celulares se sincronizan en tiempo real.',
    adminBadge: 'Admin',
    onboardingTitle: 'Cuéntanos un poquito de ti',
    onboardingSubtitle: 'Esto ayuda a tu pareja a consentirte y servirá para nuestra futura Trivia.',
    onboardingSkip: 'Responder después',
    onboardingFinish: 'Listo, entrar a Nexo',
    onboardingNext: 'Siguiente',
  },
  inicio: {
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
    evening: 'Buenas noches',
    subtitle: 'Así están',
    moodTitle: 'Cómo estamos hoy',
    changeMyMood: 'Cambiar el mío',
    noNoteMe: 'Toca para dejar una nota',
    noNotePartner: 'Sin nota por ahora',
    moodModalTitle: '¿Cómo estás hoy?',
    moodModalSub: 'Tu pareja lo verá aquí al instante',
    noteLabel: 'Nota corta (opcional)',
    notePlaceholder: 'Ej: Hoy llego tarde pero te llevo un café...',
    saveMood: 'Guardar estado',
    cycleTitle: 'Sincronización de ciclo',
    cycleAdjust: 'Ajustar',
    dayLabel: 'Día',
    ofLabel: 'de',
    nextPeriodPrefix: 'Próximo periodo aprox. en',
    daysWord: 'días',
    translatorPrefix: 'Consejo del día',
    ownerHint: 'Tu pareja ve recomendaciones según tu fase.',
    startedToday: 'Hoy empezó mi periodo',
    cartCardSingular: 'Artículo por comprar',
    cartCardPlural: 'Artículos por comprar',
    noDatesTitle: 'Sin fechas',
    noDatesSub: 'Agrega un plan próximo',
    questionCardTitle: 'Pregunta para conocernos más',
    questionCardSub: 'Guarda tus gustos para consentirte, regalar y jugar trivia pronto.',
    answerBtn: 'Responder',
    anotherQuestion: 'Otra pregunta',
    remindersLabel: 'Recordatorios',
    triviaSoonTag: 'Base para Trivia',
    inviteBannerTitle: 'Invita a tu pareja',
    inviteBannerSub: 'Comparte tu código único',
  },
  casa: {
    tabCompra: 'Mercado',
    tabFinanzas: 'Cuentas',
    searchPlaceholder: 'Buscar o agregar producto...',
    quickAddTitle: 'Agregar',
    quickAddSub: 'Icono y categoría automáticos según el nombre',
    toBuy: 'Por comprar',
    tapToCheck: 'Toca al agarrarlo',
    pantry: 'En la nevera / Despensa',
    tapToAdd: 'Toca para agregar',
    allCheckedTitle: 'Todo listo por aquí',
    allCheckedSub: 'Toca cualquier producto abajo para pasarlo al mercado.',
    noPantryFilter: 'No hay productos habituales en este filtro.',
    newProductTitle: 'Nuevo producto',
    newProductSub: 'El icono se sugiere solo, pero puedes cambiarlo',
    editProductTitle: 'Editar producto',
    editProductSub: 'Ajusta la nota, cantidad, categoría o icono',
    nameLabel: 'Nombre',
    noteQtyLabel: 'Cantidad o nota (opcional)',
    noteQtyPlaceholder: 'Ej: 2 paquetes, bien maduro, sin sal...',
    categoryLabel: 'Categoría',
    iconLabel: 'Icono',
    autoIconBadge: 'Sugerido',
    autoIconHint: 'Detectado automáticamente por nombre',
    addToListBtn: 'Agregar al mercado',
    saveChangesBtn: 'Guardar cambios',
    balanceTitle: 'Balance actual',
    owesWord: 'le debe a',
    settledTitle: 'Están a mano',
    settledSub: 'Todo cuadrado en',
    monthTotal: 'Total mes',
    addExpenseBtn: 'Anotar gasto',
    settleBtn: 'Saldar',
    allMonths: 'Todos los meses',
    movementOne: 'movimiento',
    movementMany: 'movimientos',
    noExpensesTitle: 'Sin gastos en este filtro',
    noExpensesSub: 'Anota un gasto compartido y calculamos el balance automático.',
    newExpenseTitle: 'Nuevo gasto',
    editExpenseTitle: 'Editar gasto',
    expenseSub: 'El balance se actualiza al instante',
    conceptLabel: 'Concepto',
    conceptPlaceholder: 'Ej: Mercado semanal, cena, servicios...',
    amountLabel: 'Monto',
    dateLabel: 'Fecha',
    whoPaidLabel: '¿Quién pagó?',
    splitLabel: 'Tipo de reparto',
    splitEqual: '50 / 50 partes iguales',
    splitEqualSub: 'Mitad y mitad',
    splitPropSub: 'según tus ajustes',
    splitOtherSub: 'Lo pagó por su pareja',
    saveExpenseBtn: 'Guardar gasto',
    settleTitle: 'Saldar cuentas',
    settleSub: 'Se registrará el pago y el balance quedará en',
    confirmSettleBtn: 'Confirmar pago',
    settlementWord: 'Liquidación',
    paidByPrefix: 'Pagó',
  },
  planes: {
    tabFechas: 'Fechas clave',
    tabProyectos: 'Proyectos',
    tabBucket: 'Bucket List',
    addDateBtn: 'Agregar fecha importante',
    noDatesTitle: 'Sin cuentas regresivas todavía',
    noDatesSub: 'Guarda su aniversario, cumpleaños o próximo viaje.',
    yearly: 'Anual',
    addToCalendar: 'Calendario',
    googleCalendar: 'Google Calendar',
    appleIcsCalendar: 'Apple / Otros (.ics)',
    calendarAddedToast: 'Evento listo para tu calendario',
    pending: 'Pendientes',
    completed: 'Listos',
    noPendingBucket: 'No hay planes pendientes aquí',
    noCompletedBucket: 'Aún no hay recuerdos completados',
    byPrefix: 'Por',
    newDateTitle: 'Nueva fecha clave',
    editDateTitle: 'Editar fecha',
    titleLabel: 'Título',
    typeLabel: 'Tipo',
    repeatYearlyTitle: 'Repetir cada año',
    repeatYearlySub: 'Ideal para aniversarios y cumpleaños',
    newIdeaTitle: 'Nueva idea de plan',
    editIdeaTitle: 'Editar idea',
    ideaLabel: 'Plan o antojo',
    tagLabel: 'Etiqueta',
    addToBucketBtn: 'Agregar a Bucket List',
    completeTitle: '¡Plan logrado!',
    whenDidYou: '¿Cuándo lo hicieron?',
    memoryLabel: 'Nota o recuerdo (opcional)',
    memoryPlaceholder: 'Lo que más les gustó de ese momento...',
    saveMemoryBtn: 'Guardar recuerdo',
    today: '¡Hoy!',
    tomorrow: 'Mañana',
    inDays: 'En {n} días',
    agoDay: 'Hace 1 día',
    agoDays: 'Hace {n} días',
  },
  nosotros: {
    tabMatch: 'Match',
    tabFavoritos: 'Favoritos',
    tabAjustes: 'Ajustes',
    votingAs: 'Votando como',
    switchHint: 'cambia de vista arriba para probar el Match',
    likeStamp: 'ME GUSTA',
    passStamp: 'PASO',
    leftToVotePrefix: 'Quedan',
    leftToVoteSuffix: 'por votar · Desliza o usa los botones',
    allVotedTitle: '¡Ya votaste todas estas ideas!',
    allVotedSub: 'Agrega propuestas nuevas o cambia de vista para encontrar coincidencias.',
    reviewBtn: 'Repasar',
    newIdeaBtn: 'Nueva idea',
    matchesHeading: 'Sus Matches',
    matchesEmpty: 'Cuando los dos le den «Me gusta» al mismo plan, saldrá aquí.',
    mutualMatchSub: 'Coincidencia mutua',
    savedInList: 'En lista',
    saveToBucketBtn: 'Guardar',
    matchModalTitle: '¡Match!',
    matchModalSub: 'A los dos les provoca lo mismo',
    keepVoting: 'Seguir votando',
    newProposalTitle: 'Nueva propuesta',
    newProposalSub: 'Entrará al mazo con tu «Me gusta»',
    proposalLabel: 'Idea',
    descLabel: 'Descripción corta (opcional)',
    profileCardTitle: 'Ficha de',
    clothing: 'Ropa',
    shoes: 'Zapatos',
    deliveryOrder: 'Pedido habitual de delivery',
    allergiesPrefs: 'Alergias y gustos',
    giftIdeasTitle: 'Ideas de regalo para',
    giftPlaceholder: 'Anota algo que haya comentado...',
    noGiftsYet: 'Todavía no hay ideas anotadas.',
    answersSectionTitle: 'Respuestas e intereses',
    answersSectionSub: 'Útil para consentir y para nuestra futura Trivia',
    answerNewQuestion: 'Responder una pregunta',
    noAnswersYet: 'Aún no ha respondido preguntas.',
    darkModeTitle: 'Modo oscuro',
    darkModeOn: 'Activado (carbón cálido)',
    darkModeOff: 'Desactivado (arena suave)',
    languageTitle: 'Idioma y región',
    languageSub: 'Ajusta el vocabulario y las frases',
    namesTitle: 'Nombres',
    saveNamesBtn: 'Guardar nombres',
    splitTitle: 'Reparto proporcional',
    splitNote: 'Se aplica solo a los nuevos gastos proporcionales.',
    cycleSettingsTitle: 'Sincronización de ciclo',
    cycleOwnerLabel: 'Quién registra el ciclo',
    lastPeriodLabel: 'Último periodo',
    cycleLengthLabel: 'Duración (días)',
    accountSectionTitle: 'Sesión e invitación',
    inviteCodeCardTitle: 'Código único para tu pareja',
    inviteCodeHint: 'Solo el Admin puede regenerar este código.',
    regenerateCodeBtn: 'Nuevo código',
    shareInviteBtn: 'Copiar invitación',
    remindersTitle: 'Preguntas periódicas',
    remindersSub: 'Recordatorio suave para ir conociéndose mejor',
    enableBrowserNotif: 'Avisos del navegador',
    logoutBtn: 'Cerrar sesión',
    backupTitle: 'Respaldo local',
    exportJson: 'Exportar JSON',
    importJson: 'Importar JSON',
    resetDemo: 'Resetear datos de prueba',
    resetConfirmTitle: '¿Resetear todos los datos?',
    resetConfirmSub: 'Se restaurarán los datos iniciales de ejemplo de Nexo.',
    yesReset: 'Sí, resetear',
    localStorageNote: 'Datos guardados en este dispositivo (localStorage). Listo para Supabase.',
  },
  moods: {
    energia: 'Con energía',
    cansado: 'Cansado/a',
    estresado: 'Estresado/a',
    mimoso: 'Cariñoso/a',
    plan: 'Con ganas de plan',
    espacio: 'Necesito calma',
  },
  shoppingCategories: {
    frutas_vegetales: 'Frutas & vegetales',
    pan_pasteles: 'Pan & Pasteles',
    leche_queso: 'Leche & Queso',
    carne_pescado: 'Carne & pescado',
    ingredientes_especias: 'Ingredientes & Especias',
    congelados_conveniencia: 'Congelados & Conveniencia',
    cereales_pasta: 'Cereales & Pasta',
    aperitivos_dulces: 'Aperitivos & Dulces',
    bebidas: 'Bebidas',
    hogar: 'Hogar',
    aseo_salud: 'Aseo & Salud',
    mascotas: 'Productos para mascotas',
    jardin_hogar: 'Jardín & Hogar',
    propios: 'Productos propios',
  },
  expenseCategories: {
    supermercado: 'Mercado',
    alquiler: 'Alquiler',
    suministros: 'Servicios',
    ocio: 'Salidas / Ocio',
    otros: 'Otros',
  },
  bucketCategories: {
    restaurantes: 'Comer fuera',
    escapadas: 'Escapadas',
    pelis_series: 'Pelis y Series',
    en_casa: 'En casa',
    aventura: 'Aventura',
  },
  matchCategories: {
    cenas: 'Cenas',
    finde: 'Finde',
    en_casa: 'En casa',
  },
  cyclePhases: {
    menstrual: {
      label: 'Fase Menstrual',
      energyLevel: 'Baja · Modo calma',
      personalSummary: 'Tu cuerpo pide descanso, calor y calma sin culpa. Prioriza lo esencial.',
      partnerTipTitle: 'Apoyo, calma y confort',
      partnerTipBody: 'Los primeros días suelen traer menos energía o molestias físicas. Resolver un detalle sin que te lo pida marca la diferencia.',
      partnerIdeas: ['Preparar algo caliente', 'Encargarte de la cena hoy', 'Ofrecer plan de peli y sofá'],
    },
    follicular: {
      label: 'Fase Folicular',
      energyLevel: 'En subida · Creativa',
      personalSummary: 'La energía vuelve poco a poco. Buen momento para planes nuevos y proyectos.',
      partnerTipTitle: 'Energía en subida para planes',
      partnerTipBody: 'Suele haber más ánimo y ganas de probar cosas distintas. Buen momento para proponer salidas o planes activos.',
      partnerIdeas: ['Proponer una cita fuera', 'Plan al aire libre', 'Organizar la próxima escapada'],
    },
    ovulation: {
      label: 'Ovulación',
      energyLevel: 'Pico de energía',
      personalSummary: 'Momento de mayor vitalidad, conexión social y confianza.',
      partnerTipTitle: 'Pico de energía y conexión',
      partnerTipBody: 'Suelen ser los días más sociables y activos del ciclo. Ideal para conectar a fondo y disfrutar planes juntos.',
      partnerIdeas: ['Noche de cita especial', 'Plan con amigos o salir', 'Un detalle espontáneo'],
    },
    luteal: {
      label: 'Fase Lútea',
      energyLevel: 'Energía baja · Sensible',
      personalSummary: 'Posible cansancio o bajón premenstrual. Prioriza descanso, límites sanos y planes tranquilos.',
      partnerTipTitle: 'Empatía y planes tranquilos',
      partnerTipBody: 'La energía puede bajar y la sensibilidad subir. Prioriza calma, escucha sin prisa y evita cargar con discusiones innecesarias.',
      partnerIdeas: ['Traer su antojo favorito', 'Ofrecer plan de peli/sofá', 'Preguntar: ¿te escucho o buscamos solución?'],
    },
  },
};

const ES_ES: TranslationPack = {
  ...ES_VE,
  dateLocale: 'es-ES',
  header: {
    inicio: { title: 'Nexo', subtitle: 'Nuestro día a día' },
    casa: { title: 'Mercado', subtitle: 'Lista inteligente y despensa' },
    economia: { title: 'Economía', subtitle: 'Fondo común, bolsillo e informes' },
    planes: { title: 'Planes', subtitle: 'Fechas clave e ideas' },
    nosotros: { title: 'Nosotros', subtitle: 'Conexión, gustos y ajustes' },
  },
  common: {
    ...ES_VE.common,
    add: 'Añadir',
  },
  auth: {
    ...ES_VE.auth,
    tagline: 'El espacio para vosotros dos: compra, gastos, planes y detalles.',
    emailOrPhonePlaceholder: 'tu@correo.com',
    demoHint: 'Prueba todo con datos de ejemplo y alterna entre Él / Ella.',
    localBetaNote: 'En esta beta el acceso se guarda en este móvil. Al conectar Supabase funcionará sincronizado entre ambos.',
    onboardingSubtitle: 'Esto ayuda a tu pareja a cuidarte y servirá para nuestra futura Trivia.',
    onboardingFinish: 'Listo, entrar a Nexo',
  },
  inicio: {
    ...ES_VE.inicio,
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
    evening: 'Buenas noches',
    subtitle: 'Así estáis',
    moodModalSub: 'Tu pareja lo verá al instante aquí',
    notePlaceholder: 'Ej: Hoy salgo tarde pero te llevo un café...',
    startedToday: 'Hoy empezó',
    cartCardSingular: 'Artículo por comprar',
    cartCardPlural: 'Artículos por comprar',
    noDatesSub: 'Añade un plan próximo',
    inviteBannerSub: 'Comparte vuestro código único',
  },
  casa: {
    ...ES_VE.casa,
    tabCompra: 'Compra',
    tabFinanzas: 'Finanzas',
    searchPlaceholder: 'Buscar o añadir producto...',
    quickAddTitle: 'Añadir',
    tapToCheck: 'Toca para tachar',
    pantry: 'En despensa / Habituales',
    tapToAdd: 'Toca para añadir',
    allCheckedTitle: 'Todo tachado por aquí',
    allCheckedSub: 'Toca cualquier producto habitual abajo para añadirlo a la lista.',
    addToListBtn: 'Añadir a la lista',
    owesWord: 'debe a',
    settledTitle: 'Estáis en paz',
    settledSub: 'Todo cuadrado en',
    addExpenseBtn: 'Añadir gasto',
    noExpensesSub: 'Añade un gasto compartido para calcular el balance automático.',
    conceptPlaceholder: 'Ej: Compra semanal, cena, luz...',
    amountLabel: 'Importe',
    splitEqual: '50 / 50 a partes iguales',
    splitEqualSub: 'La mitad cada uno',
    splitPropSub: 'según ajustes',
    confirmSettleBtn: 'Confirmar liquidación',
  },
  planes: {
    ...ES_VE.planes,
    addDateBtn: 'Añadir fecha importante',
    noDatesSub: 'Guarda vuestro aniversario, cumpleaños o próximo viaje.',
    completed: 'Hechos',
    whenDidYou: '¿Cuándo lo hicisteis?',
    memoryPlaceholder: 'Qué es lo que más os gustó...',
    addToBucketBtn: 'Añadir a Bucket List',
    completeTitle: '¡Plan completado!',
  },
  nosotros: {
    ...ES_VE.nosotros,
    matchesHeading: 'Vuestros Matches',
    matchesEmpty: 'Cuando ambos deis «Me gusta» al mismo plan, aparecerá aquí.',
    matchModalSub: 'A los dos os apetece lo mismo',
    allVotedSub: 'Añade propuestas nuevas o cambia de vista para descubrir coincidencias.',
    shoes: 'Zapatillas',
    deliveryOrder: 'Pedido habitual a domicilio',
    allergiesPrefs: 'Alergias y preferencias',
    giftPlaceholder: 'Apunta algo que haya mencionado...',
    noGiftsYet: 'Todavía no hay ideas apuntadas.',
    remindersSub: 'Recordatorio suave para conoceros mejor',
    resetConfirmSub: 'Se restaurarán los datos iniciales de ejemplo de Nexo.',
  },
  moods: {
    energia: 'Con energía',
    cansado: 'Cansado/a',
    estresado: 'Estresado/a',
    mimoso: 'Mimoso/a',
    plan: 'Con ganas de plan',
    espacio: 'Necesito espacio',
  },
  shoppingCategories: {
    frutas_vegetales: 'Frutas & vegetales',
    pan_pasteles: 'Pan & Pasteles',
    leche_queso: 'Leche & Queso',
    carne_pescado: 'Carne & pescado',
    ingredientes_especias: 'Ingredientes & Especias',
    congelados_conveniencia: 'Congelados & Conveniencia',
    cereales_pasta: 'Cereales & Pasta',
    aperitivos_dulces: 'Aperitivos & Dulces',
    bebidas: 'Bebidas',
    hogar: 'Hogar',
    aseo_salud: 'Aseo & Salud',
    mascotas: 'Productos para mascotas',
    jardin_hogar: 'Jardín & Hogar',
    propios: 'Productos propios',
  },
  expenseCategories: {
    supermercado: 'Supermercado',
    alquiler: 'Alquiler',
    suministros: 'Suministros',
    ocio: 'Ocio',
    otros: 'Otros',
  },
  cyclePhases: {
    ...ES_VE.cyclePhases,
    menstrual: {
      ...ES_VE.cyclePhases.menstrual,
      partnerTipTitle: 'Modo cuidado extra',
      partnerTipBody: 'Los primeros días suelen traer menos energía o molestias. Un gesto sencillo sin pedirlo vale oro.',
      partnerIdeas: ['Preparar una infusión o bolsa caliente', 'Asumir la cena hoy', 'Plan tranquilo de manta y peli'],
    },
    luteal: {
      ...ES_VE.cyclePhases.luteal,
      partnerTipTitle: 'Paciencia, escucha y detalles',
      partnerIdeas: ['Traer su snack o chocolate favorito', 'Adelantar una tarea de casa', 'Preguntar: ¿escucha o solución?'],
    },
  },
};

const EN: TranslationPack = {
  dateLocale: 'en-US',
  nav: { inicio: 'Home', casa: 'Market', economia: 'Finance', planes: 'Plans', nosotros: 'Us' },
  header: {
    inicio: { title: 'Nexo', subtitle: 'Our day to day' },
    casa: { title: 'Market', subtitle: 'Smart groceries & pantry' },
    economia: { title: 'Finance', subtitle: 'Joint fund, wallet & reports' },
    planes: { title: 'Plans', subtitle: 'Key dates & bucket list' },
    nosotros: { title: 'Us', subtitle: 'Connection, tastes & settings' },
  },
  viewRolePrefix: 'View',
  roleA: 'Him',
  roleB: 'Her',
  common: {
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    close: 'Close',
    all: 'All',
    copy: 'Copy',
    copied: 'Copied',
    optional: 'optional',
    confirm: 'Confirm',
  },
  auth: {
    tagline: 'A cozy shared space for two: groceries, expenses, dates, and little details.',
    betaBadge: 'Local beta · Supabase ready',
    loginTab: 'Sign in',
    createAdminTab: 'Create home',
    joinCodeTab: 'Invite code',
    emailOrPhone: 'Email address',
    emailOrPhonePlaceholder: 'you@email.com',
    password: 'Password',
    passwordPlaceholder: 'At least 6 characters',
    nameLabel: 'Your name',
    namePlaceholder: 'E.g. Alex or Sofia',
    householdLabel: 'Home name (optional)',
    householdPlaceholder: 'E.g. Our place',
    inviteCodeLabel: 'Invite code',
    inviteCodePlaceholder: 'E.g. NEXO-4K9M',
    loginBtn: 'Sign in',
    createAdminBtn: 'Create Admin account',
    joinBtn: 'Join with code',
    demoBtn: 'Explore demo right away',
    demoHint: 'Try everything with sample data and switch between Him / Her.',
    errInvalidId: 'Enter a valid email address.',
    errShortPass: 'Password must be at least 6 characters.',
    errWrongCreds: 'Account not found or password does not match.',
    errBadCode: 'That invite code does not match any available household.',
    errNameRequired: 'Please enter your name.',
    localBetaNote: 'In local beta mode, data stays on this device. With Supabase connected, both phones sync in real time.',
    adminBadge: 'Admin',
    onboardingTitle: 'Tell us a little about you',
    onboardingSubtitle: 'Helps your partner spoil you — and powers our future couple Trivia game.',
    onboardingSkip: 'Skip for now',
    onboardingFinish: 'Done, enter Nexo',
    onboardingNext: 'Next',
  },
  inicio: {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    subtitle: 'Here is how',
    moodTitle: 'Mood check-in',
    changeMyMood: 'Update mine',
    noNoteMe: 'Tap to add a note',
    noNotePartner: 'No note right now',
    moodModalTitle: 'How are you feeling?',
    moodModalSub: 'Your partner will see it right away',
    noteLabel: 'Short note (optional)',
    notePlaceholder: 'E.g. Running late, grabbing you coffee...',
    saveMood: 'Save mood',
    cycleTitle: 'Cycle sync',
    cycleAdjust: 'Adjust',
    dayLabel: 'Day',
    ofLabel: 'of',
    nextPeriodPrefix: 'Next period approx. in',
    daysWord: 'days',
    translatorPrefix: 'Partner translator',
    ownerHint: 'Your partner sees empathetic tips matching your phase.',
    startedToday: 'Started today',
    cartCardSingular: 'Item to buy',
    cartCardPlural: 'Items to buy',
    noDatesTitle: 'No dates yet',
    noDatesSub: 'Add an upcoming plan',
    questionCardTitle: 'Get-to-know-you prompt',
    questionCardSub: 'Save your tastes for thoughtful gifts and our future Trivia game.',
    answerBtn: 'Answer',
    anotherQuestion: 'Next prompt',
    remindersLabel: 'Reminders',
    triviaSoonTag: 'Trivia ready',
    inviteBannerTitle: 'Invite your partner',
    inviteBannerSub: 'Share your unique code',
  },
  casa: {
    tabCompra: 'Groceries',
    tabFinanzas: 'Expenses',
    searchPlaceholder: 'Search or add item...',
    quickAddTitle: 'Add',
    quickAddSub: 'Smart icon & category suggested automatically',
    toBuy: 'To buy',
    tapToCheck: 'Tap to check off',
    pantry: 'In pantry / Staples',
    tapToAdd: 'Tap to add',
    allCheckedTitle: 'All checked off!',
    allCheckedSub: 'Tap any staple below to add it to your list.',
    noPantryFilter: 'No pantry items in this filter.',
    newProductTitle: 'New item',
    newProductSub: 'Icon auto-matched, edit anytime',
    editProductTitle: 'Edit item',
    editProductSub: 'Adjust note, quantity, category, or icon',
    nameLabel: 'Name',
    noteQtyLabel: 'Qty or note (optional)',
    noteQtyPlaceholder: 'E.g. 2 packs, ripe, unsalted...',
    categoryLabel: 'Category',
    iconLabel: 'Icon',
    autoIconBadge: 'Suggested',
    autoIconHint: 'Auto-detected from item name',
    addToListBtn: 'Add to list',
    saveChangesBtn: 'Save changes',
    balanceTitle: 'Current balance',
    owesWord: 'owes',
    settledTitle: 'All settled up',
    settledSub: 'All even at',
    monthTotal: 'Month total',
    addExpenseBtn: 'Add expense',
    settleBtn: 'Settle',
    allMonths: 'All months',
    movementOne: 'entry',
    movementMany: 'entries',
    noExpensesTitle: 'No expenses here',
    noExpensesSub: 'Add a shared expense to calculate the balance automatically.',
    newExpenseTitle: 'New expense',
    editExpenseTitle: 'Edit expense',
    expenseSub: 'Balance updates immediately',
    conceptLabel: 'Description',
    conceptPlaceholder: 'E.g. Groceries, dinner, utilities...',
    amountLabel: 'Amount',
    dateLabel: 'Date',
    whoPaidLabel: 'Paid by',
    splitLabel: 'Split type',
    splitEqual: '50 / 50 equal split',
    splitEqualSub: 'Half each',
    splitPropSub: 'from settings',
    splitOtherSub: 'Paid for partner',
    saveExpenseBtn: 'Save expense',
    settleTitle: 'Settle up',
    settleSub: 'Records a settlement payment and sets balance to',
    confirmSettleBtn: 'Confirm settlement',
    settlementWord: 'Settlement',
    paidByPrefix: 'Paid by',
  },
  planes: {
    tabFechas: 'Key dates',
    tabProyectos: 'Projects',
    tabBucket: 'Bucket List',
    addDateBtn: 'Add important date',
    noDatesTitle: 'No countdowns yet',
    noDatesSub: 'Save your anniversary, birthdays, or next trip.',
    yearly: 'Yearly',
    addToCalendar: 'Calendar',
    googleCalendar: 'Google Calendar',
    appleIcsCalendar: 'Apple / Other (.ics)',
    calendarAddedToast: 'Event ready for your calendar',
    pending: 'To do',
    completed: 'Done',
    noPendingBucket: 'No pending ideas here',
    noCompletedBucket: 'No completed memories yet',
    byPrefix: 'By',
    newDateTitle: 'New key date',
    editDateTitle: 'Edit date',
    titleLabel: 'Title',
    typeLabel: 'Type',
    repeatYearlyTitle: 'Repeat yearly',
    repeatYearlySub: 'Great for anniversaries & birthdays',
    newIdeaTitle: 'New bucket list idea',
    editIdeaTitle: 'Edit idea',
    ideaLabel: 'Plan or wish',
    tagLabel: 'Tag',
    addToBucketBtn: 'Add to Bucket List',
    completeTitle: 'Memory unlocked!',
    whenDidYou: 'When did you do it?',
    memoryLabel: 'Note or memory (optional)',
    memoryPlaceholder: 'What you loved most about it...',
    saveMemoryBtn: 'Save memory',
    today: 'Today!',
    tomorrow: 'Tomorrow',
    inDays: 'In {n} days',
    agoDay: '1 day ago',
    agoDays: '{n} days ago',
  },
  nosotros: {
    tabMatch: 'Match',
    tabFavoritos: 'Favorites',
    tabAjustes: 'Settings',
    votingAs: 'Voting as',
    switchHint: 'switch view at the top to test a Match!',
    likeStamp: 'LIKE',
    passStamp: 'PASS',
    leftToVotePrefix: '',
    leftToVoteSuffix: 'left to vote · Swipe or tap buttons',
    allVotedTitle: 'You voted on all these ideas!',
    allVotedSub: 'Add new ideas or switch views to discover mutual matches.',
    reviewBtn: 'Review',
    newIdeaBtn: 'New idea',
    matchesHeading: 'Your Matches',
    matchesEmpty: 'When both of you tap Like on an idea, it shows up here.',
    mutualMatchSub: 'Mutual match',
    savedInList: 'Saved',
    saveToBucketBtn: 'Save',
    matchModalTitle: "It's a Match!",
    matchModalSub: 'You both want to do this',
    keepVoting: 'Keep voting',
    newProposalTitle: 'New idea',
    newProposalSub: 'Enters the deck with your Like',
    proposalLabel: 'Idea',
    descLabel: 'Short description (optional)',
    profileCardTitle: 'Profile:',
    clothing: 'Clothing',
    shoes: 'Shoes',
    deliveryOrder: 'Go-to delivery order',
    allergiesPrefs: 'Allergies & preferences',
    giftIdeasTitle: 'Gift ideas for',
    giftPlaceholder: 'Note something they mentioned...',
    noGiftsYet: 'No gift ideas yet.',
    answersSectionTitle: 'Interests & Q&A',
    answersSectionSub: 'Great for gifting and our future Trivia game',
    answerNewQuestion: 'Answer a question',
    noAnswersYet: 'No questions answered yet.',
    darkModeTitle: 'Dark mode',
    darkModeOn: 'On (warm charcoal)',
    darkModeOff: 'Off (soft sand)',
    languageTitle: 'Language & region',
    languageSub: 'Switches wording and regional tone',
    namesTitle: 'Names',
    saveNamesBtn: 'Save names',
    splitTitle: 'Proportional split',
    splitNote: 'Applies to new proportional expenses only.',
    cycleSettingsTitle: 'Cycle sync',
    cycleOwnerLabel: 'Tracked by',
    lastPeriodLabel: 'Last period start',
    cycleLengthLabel: 'Average length (days)',
    accountSectionTitle: 'Account & invite',
    inviteCodeCardTitle: 'Unique invite code for partner',
    inviteCodeHint: 'Only the Admin can regenerate this code.',
    regenerateCodeBtn: 'New code',
    shareInviteBtn: 'Copy invite',
    remindersTitle: 'Periodic prompts',
    remindersSub: 'Gentle reminders to keep learning about each other',
    enableBrowserNotif: 'Browser notifications',
    logoutBtn: 'Sign out',
    backupTitle: 'Local backup',
    exportJson: 'Export JSON',
    importJson: 'Import JSON',
    resetDemo: 'Reset sample data',
    resetConfirmTitle: 'Reset all data?',
    resetConfirmSub: 'This will restore the initial Nexo sample data.',
    yesReset: 'Yes, reset',
    localStorageNote: 'Data stored locally on this device (localStorage). Ready for Supabase.',
  },
  moods: {
    energia: 'Energized',
    cansado: 'Tired',
    estresado: 'Stressed',
    mimoso: 'Affectionate',
    plan: 'Up for plans',
    espacio: 'Need space',
  },
  shoppingCategories: {
    frutas_vegetales: 'Fruits & Vegetables',
    pan_pasteles: 'Bread & Bakery',
    leche_queso: 'Milk & Cheese',
    carne_pescado: 'Meat & Fish',
    ingredientes_especias: 'Ingredients & Spices',
    congelados_conveniencia: 'Frozen & Convenience',
    cereales_pasta: 'Grains & Pasta',
    aperitivos_dulces: 'Snacks & Sweets',
    bebidas: 'Beverages',
    hogar: 'Household',
    aseo_salud: 'Personal Care & Health',
    mascotas: 'Pet Supplies',
    jardin_hogar: 'Garden & Home',
    propios: 'Custom Items',
  },
  expenseCategories: {
    supermercado: 'Groceries',
    alquiler: 'Rent',
    suministros: 'Utilities',
    ocio: 'Fun / Dining',
    otros: 'Other',
  },
  bucketCategories: {
    restaurantes: 'Dining out',
    escapadas: 'Getaways',
    pelis_series: 'Movies & Shows',
    en_casa: 'At home',
    aventura: 'Adventure',
  },
  matchCategories: {
    cenas: 'Dinners',
    finde: 'Weekend',
    en_casa: 'At home',
  },
  cyclePhases: {
    menstrual: {
      label: 'Menstrual Phase',
      energyLevel: 'Low · Rest mode',
      personalSummary: 'Your body asks for warmth, calm, and guilt-free rest. Keep only what matters.',
      partnerTipTitle: 'Extra care mode',
      partnerTipBody: 'Early days can bring fatigue or cramps. Taking something off their plate without being asked means a lot.',
      partnerIdeas: ['Make tea or a warm pad', 'Handle dinner tonight', 'Cozy movie & blanket'],
    },
    follicular: {
      label: 'Follicular Phase',
      energyLevel: 'Rising · Creative',
      personalSummary: 'Energy is returning. Great time for fresh plans, talks, and new ideas.',
      partnerTipTitle: 'Great energy for plans',
      partnerTipBody: 'Optimism and curiosity tend to rise. Wonderful time to suggest a date or mini trip.',
      partnerIdeas: ['Try a new restaurant', 'Outdoor walk or plan', 'Dream up the next getaway'],
    },
    ovulation: {
      label: 'Ovulation',
      energyLevel: 'Peak · Radiant',
      personalSummary: 'Peak vitality, connection, and confidence. Enjoy the spark!',
      partnerTipTitle: 'Energy at its peak',
      partnerTipBody: 'Often the most social, lively days of the cycle. Celebrate together and connect deeply.',
      partnerIdeas: ['Special date night', 'Sincere compliment', 'Go out or dance'],
    },
    luteal: {
      label: 'Luteal Phase',
      energyLevel: 'Winding down · Sensitive',
      personalSummary: 'Slow down, protect your boundaries, and lean into cozy food and rest.',
      partnerTipTitle: 'Patience, listening & comfort',
      partnerTipBody: 'Energy drops and sensitivity rises. Listening without rushing to “fix” everything helps tremendously.',
      partnerIdeas: ['Bring their favorite snack', 'Tackle a house chore early', 'Ask: listen or solve?'],
    },
  },
};

export const TRANSLATIONS: Record<Locale, TranslationPack> = {
  'es-VE': ES_VE,
  'es-ES': ES_ES,
  en: EN,
};

export function getT(locale: Locale): TranslationPack {
  return TRANSLATIONS[locale] ?? TRANSLATIONS['es-VE'];
}

export function formatCountdownText(days: number, locale: Locale): string {
  const t = getT(locale).planes;
  if (days === 0) return t.today;
  if (days === 1) return t.tomorrow;
  if (days > 1) return t.inDays.replace('{n}', String(days));
  if (days === -1) return t.agoDay;
  return t.agoDays.replace('{n}', String(Math.abs(days)));
}
