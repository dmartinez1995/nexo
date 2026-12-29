import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Link2,
  MapPin,
  Pencil,
  PiggyBank,
  Plus,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Clock,
  Trash2,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type {
  FutureProject,
  FutureProjectCategory,
  FutureProjectHorizon,
  FutureProjectStatus,
  ProjectVote,
} from '../../types/nexo';
import { formatLocalISO } from '../../utils/dates';
import {
  calculateJointFundSummary,
  formatMoney,
  getCurrentYearMonth,
  getVisibleExpenses,
} from '../../utils/finance';
import { cleanMapsUrl } from '../../utils/maps';
import { getShortName } from '../../utils/names';
import { Modal } from '../ui/Modal';

interface FutureProjectsViewProps {
  onPromotedToDate?: () => void;
}

type StatusFilter = 'active' | 'exploring' | 'approved' | 'saving' | 'in_progress' | 'archived';

const CATEGORY_META: Record<FutureProjectCategory, { emoji: string; es: string; en: string }> = {
  viaje: { emoji: '✈️', es: 'Viaje', en: 'Trip' },
  remodelacion: { emoji: '🛠️', es: 'Remodelación', en: 'Renovation' },
  compra: { emoji: '🛋️', es: 'Compra importante', en: 'Big purchase' },
  hogar: { emoji: '🏡', es: 'Hogar', en: 'Home' },
  experiencia: { emoji: '🎟️', es: 'Experiencia', en: 'Experience' },
  otro: { emoji: '✨', es: 'Otro', en: 'Other' },
};

const STATUS_META: Record<
  FutureProjectStatus,
  { es: string; en: string; badgeClass: string }
> = {
  exploring: {
    es: 'En estudio',
    en: 'Exploring',
    badgeClass: 'bg-amber-soft dark:bg-amber/20 text-amber dark:text-amber-light',
  },
  approved: {
    es: 'Aprobado',
    en: 'Approved',
    badgeClass: 'bg-sage-soft dark:bg-sage/25 text-sage dark:text-sage-light',
  },
  saving: {
    es: 'Ahorrando',
    en: 'Saving',
    badgeClass: 'bg-sky/15 dark:bg-sky/20 text-sky dark:text-sky-light',
  },
  in_progress: {
    es: 'En marcha',
    en: 'In progress',
    badgeClass: 'bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light',
  },
  done: {
    es: 'Hecho',
    en: 'Done',
    badgeClass: 'bg-sage text-white',
  },
  discarded: {
    es: 'Descartado',
    en: 'Discarded',
    badgeClass: 'bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-night-muted',
  },
};

const STATUS_STEPPER: FutureProjectStatus[] = [
  'exploring',
  'approved',
  'saving',
  'in_progress',
  'done',
];

const HORIZON_META: Record<FutureProjectHorizon, { es: string; en: string }> = {
  soon: { es: 'Próximos meses', en: 'Soon' },
  this_year: { es: 'Este año', en: 'This year' },
  later: { es: 'Más adelante', en: 'Later' },
};

const PROJECT_EMOJIS = ['✈️', '🏖️', '🏔️', '🛋️', '🛠️', '🏡', '🚗', '💻', '🎉', '💍', '🐾', '✨'];

const QUICK_TEMPLATES: Array<{
  key: string;
  category: FutureProjectCategory;
  emoji: string;
  es: string;
  en: string;
  checklistEs: string[];
  checklistEn: string[];
}> = [
  {
    key: 'trip',
    category: 'viaje',
    emoji: '✈️',
    es: 'Viaje',
    en: 'Trip',
    checklistEs: ['Elegir fechas', 'Comparar vuelos', 'Reservar alojamiento'],
    checklistEn: ['Pick dates', 'Compare flights', 'Book stay'],
  },
  {
    key: 'reno',
    category: 'remodelacion',
    emoji: '🛠️',
    es: 'Remodelación',
    en: 'Renovation',
    checklistEs: ['Tomar medidas', 'Pedir 2 presupuestos', 'Elegir materiales'],
    checklistEn: ['Measure space', 'Get 2 quotes', 'Choose materials'],
  },
  {
    key: 'buy',
    category: 'compra',
    emoji: '🛋️',
    es: 'Compra importante',
    en: 'Big purchase',
    checklistEs: ['Comparar modelos y precios', 'Leer reseñas', 'Definir fecha de compra'],
    checklistEn: ['Compare models & prices', 'Read reviews', 'Set target date'],
  },
];

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function safeUrl(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://${clean}`;
}

export function FutureProjectsView({ onPromotedToDate }: FutureProjectsViewProps) {
  const {
    locale,
    state,
    addFutureProject,
    updateFutureProject,
    deleteFutureProject,
    voteFutureProject,
    addImportantDate,
    pushToast,
  } = useNexo();

  const isEn = locale === 'en';
  const currency = state.settings.currency;
  const fin = state.settings.finance;
  const discreet = Boolean(fin.discreetMode);
  const fmt = (val: number) => (discreet ? '••••' : formatMoney(val, currency));

  const projects = useMemo(() => state.futureProjects ?? [], [state.futureProjects]);
  const [filter, setFilter] = useState<StatusFilter>('active');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Inputs por tarjeta expandida
  const [proDrafts, setProDrafts] = useState<Record<string, string>>({});
  const [conDrafts, setConDrafts] = useState<Record<string, string>>({});
  const [checkDrafts, setCheckDrafts] = useState<Record<string, string>>({});
  const [linkLabelDrafts, setLinkLabelDrafts] = useState<Record<string, string>>({});
  const [linkUrlDrafts, setLinkUrlDrafts] = useState<Record<string, string>>({});
  const [customSaveDrafts, setCustomSaveDrafts] = useState<Record<string, string>>({});

  // Modal crear/editar
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FutureProject | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<FutureProjectCategory>('viaje');
  const [emoji, setEmoji] = useState('✈️');
  const [horizon, setHorizon] = useState<FutureProjectHorizon>('this_year');
  const [description, setDescription] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetIdeal, setBudgetIdeal] = useState('');
  const [savedAmount, setSavedAmount] = useState('0');
  const [monthlyTarget, setMonthlyTarget] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [placeName, setPlaceName] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [templateChecklist, setTemplateChecklist] = useState<string[]>([]);

  // Colchón mensual de Economía para comparar metas de ahorro (sin romper si Economía está oculta)
  const monthlyCushion = useMemo(() => {
    if (fin.showFinanceTab === false || fin.financeMode !== 'joint_and_personal') return null;
    const visible = getVisibleExpenses(state.expenses, state.activeUserId);
    const summary = calculateJointFundSummary(
      visible,
      state.contributions ?? [],
      fin.jointAccount,
      getCurrentYearMonth(),
      { prorateCostco: Boolean(fin.prorateCostco) }
    );
    return summary.remainingCushion;
  }, [fin, state.activeUserId, state.contributions, state.expenses]);

  const filteredProjects = useMemo(() => {
    return projects
      .filter((p) => {
        if (filter === 'active') return p.status !== 'done' && p.status !== 'discarded';
        if (filter === 'archived') return p.status === 'done' || p.status === 'discarded';
        return p.status === filter;
      })
      .sort((a, b) => {
        const aMatch = a.votes.A === 'yes' && a.votes.B === 'yes' ? 1 : 0;
        const bMatch = b.votes.A === 'yes' && b.votes.B === 'yes' ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [filter, projects]);

  const openNewModal = () => {
    setEditing(null);
    setTitle('');
    setCategory('viaje');
    setEmoji('✈️');
    setHorizon('this_year');
    setDescription('');
    setBudgetMin('');
    setBudgetIdeal('');
    setSavedAmount('0');
    setMonthlyTarget('');
    setTargetDate('');
    setPlaceName('');
    setMapsUrl('');
    setTemplateChecklist([]);
    setModalOpen(true);
  };

  const openEditModal = (p: FutureProject) => {
    setEditing(p);
    setTitle(p.title);
    setCategory(p.category);
    setEmoji(p.emoji);
    setHorizon(p.horizon);
    setDescription(p.description);
    setBudgetMin(p.budgetMin != null ? String(p.budgetMin) : '');
    setBudgetIdeal(p.budgetIdeal != null ? String(p.budgetIdeal) : '');
    setSavedAmount(String(p.savedAmount ?? 0));
    setMonthlyTarget(p.monthlyTarget != null ? String(p.monthlyTarget) : '');
    setTargetDate(p.targetDate ?? '');
    setPlaceName(p.placeName ?? '');
    setMapsUrl(p.mapsUrl ?? '');
    setTemplateChecklist([]);
    setModalOpen(true);
  };

  const applyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setCategory(tpl.category);
    setEmoji(tpl.emoji);
    setTemplateChecklist(isEn ? tpl.checklistEn : tpl.checklistEs);
  };

  const parseOptNum = (raw: string): number | undefined => {
    const clean = raw.trim().replace(',', '.');
    if (!clean) return undefined;
    const n = Number(clean);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : undefined;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      category,
      emoji,
      horizon,
      description: description.trim(),
      budgetMin: parseOptNum(budgetMin),
      budgetIdeal: parseOptNum(budgetIdeal),
      savedAmount: parseOptNum(savedAmount) ?? 0,
      monthlyTarget: parseOptNum(monthlyTarget),
      targetDate: targetDate.trim() || undefined,
      placeName: placeName.trim() || undefined,
      mapsUrl: mapsUrl.trim() || undefined,
    };

    if (editing) {
      updateFutureProject(editing.id, payload);
      pushToast(isEn ? 'Project updated' : 'Proyecto actualizado', { emoji, tone: 'success' });
    } else {
      addFutureProject({
        ...payload,
        status: 'exploring',
        votes: { [state.activeUserId]: 'yes' },
        pros: [],
        cons: [],
        checklist: templateChecklist.map((text) => ({ id: uid('chk'), text, done: false })),
        links: [],
      });
    }
    setModalOpen(false);
  };

  const handleVote = (project: FutureProject, vote: ProjectVote) => {
    const curVote = project.votes[state.activeUserId];
    voteFutureProject(project.id, curVote === vote ? null : vote);
  };

  const handleAddSaving = (project: FutureProject, delta: number) => {
    if (!Number.isFinite(delta) || delta === 0) return;
    const next = Math.max(0, Math.round(((project.savedAmount ?? 0) + delta) * 100) / 100);
    updateFutureProject(project.id, {
      savedAmount: next,
      status: project.status === 'approved' && delta > 0 ? 'saving' : project.status,
    });
    pushToast(
      isEn ? `Saved updated: ${fmt(next)}` : `Hucha actualizada: ${fmt(next)}`,
      { emoji: '🐷', tone: 'success' }
    );
  };

  const handlePromoteToDate = (project: FutureProject) => {
    addImportantDate({
      title: project.title,
      date: project.targetDate || formatLocalISO(new Date()),
      emoji: project.emoji,
      type: project.category === 'viaje' ? 'viaje' : 'otro',
      recurringYearly: false,
      note: project.description || undefined,
      placeName: project.placeName || undefined,
      mapsUrl: project.mapsUrl || undefined,
      budget: project.budgetIdeal ? fmt(project.budgetIdeal) : undefined,
    });
    pushToast(
      isEn ? 'Added to Key Dates!' : '¡Llevado a Fechas clave!',
      { emoji: '📅', tone: 'success' }
    );
    onPromotedToDate?.();
  };

  const filterChips: Array<{ id: StatusFilter; es: string; en: string }> = [
    { id: 'active', es: 'Activos', en: 'Active' },
    { id: 'exploring', es: 'En estudio', en: 'Exploring' },
    { id: 'approved', es: 'Aprobados', en: 'Approved' },
    { id: 'saving', es: 'Ahorrando', en: 'Saving' },
    { id: 'in_progress', es: 'En marcha', en: 'In progress' },
    { id: 'archived', es: 'Hechos / Otros', en: 'Archived' },
  ];

  const userAShort = getShortName(state.users.A.name);
  const userBShort = getShortName(state.users.B.name);

  return (
    <div className="space-y-3.5">
      <button
        id="project-add-btn"
        type="button"
        onClick={openNewModal}
        className="w-full h-11 rounded-full bg-terracotta text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 shadow-sm nexo-tactile"
      >
        <Plus className="w-4 h-4" strokeWidth={2.5} />
        {isEn ? 'New future project' : 'Nuevo proyecto o idea'}
      </button>

      {/* Filtros de estado */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {filterChips.map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`shrink-0 h-8 px-3 rounded-full text-[11.5px] font-bold border nexo-tactile ${
                active
                  ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                  : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
              }`}
            >
              {isEn ? chip.en : chip.es}
            </button>
          );
        })}
      </div>

      {filteredProjects.length === 0 ? (
        <div className="rounded-[28px] nexo-glass-card border border-dashed p-7 text-center space-y-1.5">
          <p className="text-[28px] leading-none">🗺️</p>
          <p className="text-[13.5px] font-bold text-ink dark:text-night-ink">
            {isEn ? 'No projects in this view yet' : 'Aún no hay proyectos en esta vista'}
          </p>
          <p className="text-[12px] text-ink-soft dark:text-night-muted">
            {isEn
              ? 'Save trips, renovations or big purchases to decide and save together.'
              : 'Apunta viajes, remodelaciones o compras grandes para decidir y ahorrar juntos.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProjects.map((project) => {
            const expanded = Boolean(expandedIds[project.id]);
            const isMatch = project.votes.A === 'yes' && project.votes.B === 'yes';
            const myVote = project.votes[state.activeUserId];
            const catMeta = CATEGORY_META[project.category];
            const stMeta = STATUS_META[project.status];
            const horizonMeta = HORIZON_META[project.horizon];
            const target = project.budgetIdeal ?? project.budgetMin ?? 0;
            const pct = target > 0 ? Math.min(100, Math.round((project.savedAmount / target) * 100)) : 0;
            const remaining = Math.max(0, target - project.savedAmount);
            const monthsEst =
              project.monthlyTarget && project.monthlyTarget > 0 && remaining > 0
                ? Math.ceil(remaining / project.monthlyTarget)
                : null;
            const doneChecks = project.checklist.filter((c) => c.done).length;
            const mapsHref = cleanMapsUrl(project.mapsUrl, project.placeName);
            const fitsCushion =
              monthlyCushion !== null && project.monthlyTarget != null && project.monthlyTarget > 0
                ? monthlyCushion >= project.monthlyTarget
                : null;

            return (
              <article
                key={project.id}
                id={`project-card-${project.id}`}
                className="rounded-[28px] nexo-glass-card border p-4 space-y-3"
              >
                {/* Cabecera */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated flex items-center justify-center text-[22px] shrink-0">
                      {project.emoji}
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-[15px] font-extrabold text-ink dark:text-night-ink leading-snug">
                        {project.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${stMeta.badgeClass}`}>
                          {isEn ? stMeta.en : stMeta.es}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-cream-deep/80 dark:bg-night-elevated text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                          {isEn ? catMeta.en : catMeta.es}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-cream-deep/80 dark:bg-night-elevated text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                          {isEn ? horizonMeta.en : horizonMeta.es}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(project)}
                      aria-label={isEn ? 'Edit project' : 'Editar proyecto'}
                      className="p-1.5 rounded-full text-ink-soft hover:text-ink dark:hover:text-white"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFutureProject(project.id)}
                      aria-label={isEn ? 'Delete project' : 'Eliminar proyecto'}
                      className="p-1.5 rounded-full text-ink-soft hover:text-rose"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {project.description && (
                  <p className="text-[12.5px] text-ink-soft dark:text-night-muted leading-relaxed">
                    {project.description}
                  </p>
                )}

                {/* Banner de Match cuando ambos votan "¡Sí!" */}
                {isMatch && project.status === 'exploring' && (
                  <div className="rounded-2xl bg-sage-soft dark:bg-sage/20 border border-sage/35 px-3 py-2.5 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[12px] font-extrabold text-sage dark:text-sage-light flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      {isEn ? 'Match! Both want to do this' : '¡Match! Ambos quieren hacerlo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateFutureProject(project.id, { status: 'approved' })}
                      className="h-7 px-3 rounded-full bg-sage text-white text-[11px] font-bold nexo-tactile"
                    >
                      {isEn ? 'Approve' : 'Aprobar proyecto'}
                    </button>
                  </div>
                )}

                {/* Votación mutua */}
                <div className="space-y-1.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'yes' as const, label: isEn ? 'Yes!' : '¡Sí!', icon: ThumbsUp, activeCls: 'bg-sage text-white border-sage' },
                        { id: 'later' as const, label: isEn ? 'Later' : 'Más adelante', icon: Clock, activeCls: 'bg-amber text-white border-amber' },
                        { id: 'no' as const, label: isEn ? 'Pass' : 'Descartar', icon: ThumbsDown, activeCls: 'bg-rose text-white border-rose' },
                      ]
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = myVote === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleVote(project, opt.id)}
                          className={`h-8 rounded-full border text-[11px] font-bold flex items-center justify-center gap-1 nexo-tactile ${
                            active
                              ? opt.activeCls
                              : 'bg-white/75 dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                          }`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between text-[10.5px] font-semibold text-ink-soft dark:text-night-muted px-1">
                    <span>
                      {userAShort}: {formatVoteBadge(project.votes.A, isEn)}
                    </span>
                    <span>
                      {userBShort}: {formatVoteBadge(project.votes.B, isEn)}
                    </span>
                  </div>
                </div>

                {/* Mini-hucha y relación con Economía */}
                {(target > 0 || project.savedAmount > 0 || project.monthlyTarget) && (
                  <div className="rounded-2xl bg-cream/80 dark:bg-night-elevated/80 border border-line/60 dark:border-night-line p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="font-bold text-ink dark:text-night-ink flex items-center gap-1.5">
                        <PiggyBank className="w-4 h-4 text-sage shrink-0" />
                        {fmt(project.savedAmount)}
                        {target > 0 && (
                          <span className="text-ink-soft dark:text-night-muted font-semibold">
                            / {fmt(target)}
                          </span>
                        )}
                      </span>
                      {project.budgetMin != null && project.budgetIdeal != null && project.budgetMin !== project.budgetIdeal ? (
                        <span className="text-[10.5px] font-semibold text-ink-soft dark:text-night-muted tabular-nums">
                          {fmt(project.budgetMin)}–{fmt(project.budgetIdeal)}
                        </span>
                      ) : target > 0 ? (
                        <span className="text-[11px] font-extrabold text-sage dark:text-sage-light tabular-nums">
                          {pct}%
                        </span>
                      ) : null}
                    </div>

                    {target > 0 && (
                      <div className="w-full h-2 rounded-full bg-cream-deep dark:bg-night overflow-hidden">
                        <div
                          className="h-full rounded-full bg-sage transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 flex-wrap text-[10.5px] text-ink-soft dark:text-night-muted">
                      <span>
                        {monthsEst !== null
                          ? isEn
                            ? `~${monthsEst} mo at ${fmt(project.monthlyTarget!)}/mo`
                            : `~${monthsEst} ${monthsEst === 1 ? 'mes' : 'meses'} a ${fmt(project.monthlyTarget!)}/mes`
                          : project.monthlyTarget
                          ? `${fmt(project.monthlyTarget)}/mes`
                          : isEn
                          ? 'Set a monthly target to estimate timeline'
                          : 'Añade meta mensual para estimar meses'}
                      </span>
                      {fitsCushion !== null && (
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            fitsCushion
                              ? 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light'
                              : 'bg-amber-soft dark:bg-amber/20 text-amber dark:text-amber-light'
                          }`}
                        >
                          {fitsCushion
                            ? isEn
                              ? 'Fits cushion'
                              : 'Cabe en el colchón'
                            : isEn
                            ? 'Above cushion'
                            : 'Ajustar colchón'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleAddSaving(project, 50)}
                        className="h-7 px-2.5 rounded-full bg-white dark:bg-night border border-line dark:border-night-line text-[11px] font-bold text-ink dark:text-night-ink nexo-tactile"
                      >
                        +50 {currency.symbol}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddSaving(project, 100)}
                        className="h-7 px-2.5 rounded-full bg-white dark:bg-night border border-line dark:border-night-line text-[11px] font-bold text-ink dark:text-night-ink nexo-tactile"
                      >
                        +100 {currency.symbol}
                      </button>
                      <div className="flex items-center gap-1 flex-1 min-w-[115px]">
                        <input
                          type="number"
                          step="any"
                          placeholder={isEn ? 'Other €' : 'Otro'}
                          value={customSaveDrafts[project.id] ?? ''}
                          onChange={(e) =>
                            setCustomSaveDrafts((prev) => ({ ...prev, [project.id]: e.target.value }))
                          }
                          className="w-full h-7 px-2 rounded-full bg-white dark:bg-night border border-line dark:border-night-line text-[11px] text-ink dark:text-night-ink"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const n = Number((customSaveDrafts[project.id] ?? '').replace(',', '.'));
                            if (!Number.isFinite(n) || n === 0) return;
                            handleAddSaving(project, n);
                            setCustomSaveDrafts((prev) => ({ ...prev, [project.id]: '' }));
                          }}
                          className="h-7 px-2.5 rounded-full bg-sage text-white text-[11px] font-bold shrink-0"
                        >
                          OK
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Botón desplegable */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedIds((prev) => ({ ...prev, [project.id]: !prev[project.id] }))
                  }
                  className="w-full pt-1 flex items-center justify-between text-[11.5px] font-bold text-terracotta dark:text-terracotta-light"
                >
                  <span>
                    {expanded
                      ? isEn
                        ? 'Hide details'
                        : 'Ocultar detalles'
                      : isEn
                      ? `Details · ${project.pros.length}+/${project.cons.length}− · ${doneChecks}/${project.checklist.length} tasks`
                      : `Detalles · ${project.pros.length} pros · ${project.cons.length} contras · ${doneChecks}/${project.checklist.length} tareas`}
                  </span>
                  {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {expanded && (
                  <div className="pt-2 border-t border-line/60 dark:border-night-line space-y-3.5">
                    {/* Selector de estado */}
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
                        {isEn ? 'Stage' : 'Estado del proyecto'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {STATUS_STEPPER.map((st) => {
                          const meta = STATUS_META[st];
                          const active = project.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateFutureProject(project.id, { status: st })}
                              className={`h-7 px-2.5 rounded-full text-[11px] font-bold border nexo-tactile ${
                                active
                                  ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                                  : 'bg-white/75 dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                              }`}
                            >
                              {isEn ? meta.en : meta.es}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => updateFutureProject(project.id, { status: 'discarded' })}
                          className={`h-7 px-2.5 rounded-full text-[11px] font-bold border nexo-tactile ${
                            project.status === 'discarded'
                              ? 'bg-rose text-white border-rose'
                              : 'bg-white/75 dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                          }`}
                        >
                          {isEn ? 'Discard' : 'Descartar'}
                        </button>
                      </div>
                    </div>

                    {/* Pros y Contras */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="rounded-2xl bg-sage-soft/45 dark:bg-sage/10 p-2.5 space-y-1.5">
                        <p className="text-[11px] font-bold text-sage dark:text-sage-light">
                          👍 {isEn ? 'Pros' : 'Pros'}
                        </p>
                        {project.pros.map((item) => (
                          <div key={item.id} className="flex items-start justify-between gap-1.5 text-[11.5px]">
                            <span className="text-ink dark:text-night-ink">
                              {item.text}{' '}
                              <span className="text-[10px] text-ink-soft dark:text-night-muted">
                                ({item.by === 'A' ? userAShort : userBShort})
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateFutureProject(project.id, {
                                  pros: project.pros.filter((x) => x.id !== item.id),
                                })
                              }
                              className="text-ink-soft hover:text-rose shrink-0"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                        <div className="flex gap-1">
                          <input
                            type="text"
                            value={proDrafts[project.id] ?? ''}
                            onChange={(e) =>
                              setProDrafts((prev) => ({ ...prev, [project.id]: e.target.value }))
                            }
                            placeholder={isEn ? 'Add pro...' : 'Añadir pro...'}
                            className="flex-1 h-7 px-2 rounded-lg bg-white dark:bg-night border border-line dark:border-night-line text-[11.5px]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const txt = (proDrafts[project.id] ?? '').trim();
                              if (!txt) return;
                              updateFutureProject(project.id, {
                                pros: [...project.pros, { id: uid('pro'), text: txt, by: state.activeUserId }],
                              });
                              setProDrafts((prev) => ({ ...prev, [project.id]: '' }));
                            }}
                            className="h-7 px-2 rounded-lg bg-sage text-white text-[11px] font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-rose-soft/45 dark:bg-rose/10 p-2.5 space-y-1.5">
                        <p className="text-[11px] font-bold text-rose dark:text-rose-light">
                          👎 {isEn ? 'Cons / Risks' : 'Contras / Retos'}
                        </p>
                        {project.cons.map((item) => (
                          <div key={item.id} className="flex items-start justify-between gap-1.5 text-[11.5px]">
                            <span className="text-ink dark:text-night-ink">
                              {item.text}{' '}
                              <span className="text-[10px] text-ink-soft dark:text-night-muted">
                                ({item.by === 'A' ? userAShort : userBShort})
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateFutureProject(project.id, {
                                  cons: project.cons.filter((x) => x.id !== item.id),
                                })
                              }
                              className="text-ink-soft hover:text-rose shrink-0"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                        <div className="flex gap-1">
                          <input
                            type="text"
                            value={conDrafts[project.id] ?? ''}
                            onChange={(e) =>
                              setConDrafts((prev) => ({ ...prev, [project.id]: e.target.value }))
                            }
                            placeholder={isEn ? 'Add con...' : 'Añadir contra...'}
                            className="flex-1 h-7 px-2 rounded-lg bg-white dark:bg-night border border-line dark:border-night-line text-[11.5px]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const txt = (conDrafts[project.id] ?? '').trim();
                              if (!txt) return;
                              updateFutureProject(project.id, {
                                cons: [...project.cons, { id: uid('con'), text: txt, by: state.activeUserId }],
                              });
                              setConDrafts((prev) => ({ ...prev, [project.id]: '' }));
                            }}
                            className="h-7 px-2 rounded-lg bg-rose text-white text-[11px] font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Checklist accionable */}
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
                        Checklist ({doneChecks}/{project.checklist.length})
                      </p>
                      {project.checklist.map((chk) => (
                        <div key={chk.id} className="flex items-center gap-2 text-[12px]">
                          <button
                            type="button"
                            onClick={() =>
                              updateFutureProject(project.id, {
                                checklist: project.checklist.map((c) =>
                                  c.id === chk.id ? { ...c, done: !c.done } : c
                                ),
                              })
                            }
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              chk.done
                                ? 'bg-sage border-sage text-white'
                                : 'border-line dark:border-night-line bg-white dark:bg-night'
                            }`}
                          >
                            {chk.done && <Check className="w-3 h-3" strokeWidth={3} />}
                          </button>
                          <span
                            className={`flex-1 ${
                              chk.done
                                ? 'line-through text-ink-soft dark:text-night-muted'
                                : 'text-ink dark:text-night-ink'
                            }`}
                          >
                            {chk.text}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateFutureProject(project.id, {
                                checklist: project.checklist.filter((c) => c.id !== chk.id),
                              })
                            }
                            className="text-ink-soft hover:text-rose"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      <div className="flex gap-1.5 pt-0.5">
                        <input
                          type="text"
                          value={checkDrafts[project.id] ?? ''}
                          onChange={(e) =>
                            setCheckDrafts((prev) => ({ ...prev, [project.id]: e.target.value }))
                          }
                          placeholder={isEn ? 'Add task step...' : 'Añadir paso o tarea...'}
                          className="flex-1 h-8 px-2.5 rounded-xl bg-white dark:bg-night border border-line dark:border-night-line text-[12px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = (checkDrafts[project.id] ?? '').trim();
                            if (!txt) return;
                            updateFutureProject(project.id, {
                              checklist: [...project.checklist, { id: uid('chk'), text: txt, done: false }],
                            });
                            setCheckDrafts((prev) => ({ ...prev, [project.id]: '' }));
                          }}
                          className="h-8 px-3 rounded-xl bg-ink dark:bg-night-ink text-cream dark:text-night text-[11.5px] font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Enlaces y Maps */}
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted flex items-center gap-1">
                        <Link2 className="w-3 h-3" />
                        {isEn ? 'Links & location' : 'Enlaces y lugar'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {mapsHref && (
                          <a
                            href={mapsHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light text-[11px] font-bold"
                          >
                            <MapPin className="w-3 h-3" />
                            {project.placeName || 'Google Maps'}
                          </a>
                        )}
                        {project.links.map((lk) => (
                          <span
                            key={lk.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-night border border-line dark:border-night-line text-[11px] font-semibold"
                          >
                            <a
                              href={safeUrl(lk.url)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-terracotta dark:text-terracotta-light"
                            >
                              <ExternalLink className="w-3 h-3" />
                              {lk.label}
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                updateFutureProject(project.id, {
                                  links: project.links.filter((x) => x.id !== lk.id),
                                })
                              }
                              className="text-ink-soft hover:text-rose ml-0.5"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-1.5">
                        <input
                          type="text"
                          value={linkLabelDrafts[project.id] ?? ''}
                          onChange={(e) =>
                            setLinkLabelDrafts((prev) => ({ ...prev, [project.id]: e.target.value }))
                          }
                          placeholder={isEn ? 'Label (Airbnb, IKEA…)' : 'Nombre (Vuelos, IKEA…)'}
                          className="h-8 px-2.5 rounded-xl bg-white dark:bg-night border border-line dark:border-night-line text-[11.5px]"
                        />
                        <input
                          type="text"
                          value={linkUrlDrafts[project.id] ?? ''}
                          onChange={(e) =>
                            setLinkUrlDrafts((prev) => ({ ...prev, [project.id]: e.target.value }))
                          }
                          placeholder="https://..."
                          className="h-8 px-2.5 rounded-xl bg-white dark:bg-night border border-line dark:border-night-line text-[11.5px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const url = (linkUrlDrafts[project.id] ?? '').trim();
                            if (!url) return;
                            const label = (linkLabelDrafts[project.id] ?? '').trim() || 'Link';
                            updateFutureProject(project.id, {
                              links: [...project.links, { id: uid('lnk'), label, url: safeUrl(url) }],
                            });
                            setLinkLabelDrafts((prev) => ({ ...prev, [project.id]: '' }));
                            setLinkUrlDrafts((prev) => ({ ...prev, [project.id]: '' }));
                          }}
                          className="h-8 px-3 rounded-xl bg-cream-deep dark:bg-night-elevated text-[11.5px] font-bold text-ink dark:text-night-ink"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Promover a Fechas clave */}
                    <button
                      type="button"
                      onClick={() => handlePromoteToDate(project)}
                      className="w-full h-9 rounded-full bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light text-[12px] font-bold flex items-center justify-center gap-1.5 nexo-tactile"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      {isEn ? 'Promote to Key Dates' : 'Llevar a Fechas clave'}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal crear/editar proyecto */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? isEn
              ? 'Edit project'
              : 'Editar proyecto'
            : isEn
            ? 'New future project'
            : 'Nuevo proyecto o decisión'
        }
        subtitle={
          isEn
            ? 'Compare ideas together, set a budget, and save toward your goal.'
            : 'Decidan juntos, pongan presupuesto y lleven la hucha paso a paso.'
        }
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          {!editing && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
                {isEn ? 'Quick templates' : 'Plantillas rápidas'}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className={`p-2 rounded-2xl border text-[11px] font-bold flex flex-col items-center gap-0.5 nexo-tactile ${
                      category === tpl.category
                        ? 'bg-sage-soft dark:bg-sage/20 border-sage text-sage dark:text-sage-light'
                        : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-night-ink'
                    }`}
                  >
                    <span className="text-[18px]">{tpl.emoji}</span>
                    <span className="truncate max-w-full">{isEn ? tpl.en : tpl.es}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11.5px] font-bold text-ink-soft dark:text-night-muted mb-1">
              {isEn ? 'Title' : 'Título'}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isEn ? 'e.g. Japan trip, new sofa...' : 'Ej. Viaje a Japón, remodelar cocina…'}
              className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-night-ink"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PROJECT_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmoji(em)}
                className={`w-9 h-9 rounded-xl text-[18px] flex items-center justify-center border ${
                  emoji === em
                    ? 'bg-terracotta-soft border-terracotta scale-105'
                    : 'bg-white dark:bg-night-elevated border-line dark:border-night-line'
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-bold text-ink-soft dark:text-night-muted mb-1">
                {isEn ? 'Category' : 'Categoría'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FutureProjectCategory)}
                className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] font-semibold"
              >
                {(Object.keys(CATEGORY_META) as FutureProjectCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {CATEGORY_META[k].emoji} {isEn ? CATEGORY_META[k].en : CATEGORY_META[k].es}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11.5px] font-bold text-ink-soft dark:text-night-muted mb-1">
                {isEn ? 'Timeline' : 'Horizonte'}
              </label>
              <select
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as FutureProjectHorizon)}
                className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] font-semibold"
              >
                {(Object.keys(HORIZON_META) as FutureProjectHorizon[]).map((h) => (
                  <option key={h} value={h}>
                    {isEn ? HORIZON_META[h].en : HORIZON_META[h].es}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-bold text-ink-soft dark:text-night-muted mb-1">
              {isEn ? 'Short note' : 'Descripción breve'}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isEn ? 'What matters most about this idea?' : '¿Qué es lo que más nos ilusiona o importa?'}
              className="w-full p-2.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-ink-soft dark:text-night-muted mb-1">
                {isEn ? `Min budget (${currency.symbol})` : `Mínimo (${currency.symbol})`}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-soft dark:text-night-muted mb-1">
                {isEn ? `Ideal budget (${currency.symbol})` : `Ideal (${currency.symbol})`}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={budgetIdeal}
                onChange={(e) => setBudgetIdeal(e.target.value)}
                className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-ink-soft dark:text-night-muted mb-1">
                {isEn ? `Already saved (${currency.symbol})` : `Ahorrado (${currency.symbol})`}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={savedAmount}
                onChange={(e) => setSavedAmount(e.target.value)}
                className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-soft dark:text-night-muted mb-1">
                {isEn ? `Monthly target (${currency.symbol})` : `Ahorro/mes (${currency.symbol})`}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={monthlyTarget}
                onChange={(e) => setMonthlyTarget(e.target.value)}
                className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-ink-soft dark:text-night-muted mb-1">
                {isEn ? 'Target date (optional)' : 'Fecha objetivo (opcional)'}
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-soft dark:text-night-muted mb-1">
                {isEn ? 'Place (optional)' : 'Lugar (opcional)'}
              </label>
              <input
                type="text"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                placeholder="Italia, tienda…"
                className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-ink-soft dark:text-night-muted mb-1">
              {isEn ? 'Google Maps URL (optional)' : 'Enlace Google Maps (opcional)'}
            </label>
            <input
              type="text"
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px]"
            />
          </div>

          <button
            id="project-save-btn"
            type="submit"
            className="w-full h-11 rounded-full bg-terracotta text-white font-bold text-[13.5px] nexo-tactile"
          >
            {editing ? (isEn ? 'Save changes' : 'Guardar cambios') : isEn ? 'Create project' : 'Crear proyecto'}
          </button>
        </form>
      </Modal>
    </div>
  );
}

function formatVoteBadge(vote: ProjectVote | undefined, isEn: boolean): string {
  if (vote === 'yes') return isEn ? '👍 Yes' : '👍 Sí';
  if (vote === 'later') return isEn ? '⏳ Later' : '⏳ Luego';
  if (vote === 'no') return isEn ? '👎 Pass' : '👎 No';
  return isEn ? 'Pending' : 'Pendiente';
}
