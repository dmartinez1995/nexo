import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, Plus, ReceiptText, Sparkles, Trash2 } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { DEFAULT_SHOPPING_CATALOG } from '../../data/defaultCatalog';
import type { ShoppingCategory } from '../../types/nexo';
import { suggestProductMeta } from '../../utils/shoppingMatcher';
import { calculateAvgIntervalDays } from '../../utils/shoppingSuggestions';
import { Modal } from '../ui/Modal';
import { ProductGlyph } from '../ui/ProductGlyph';

interface SupermarketReceiptModalProps {
  open: boolean;
  onClose: () => void;
  initialDate?: string;
  initialStore?: string;
}

interface DetectedCandidate {
  key: string;
  name: string;
  emoji: string;
  category: ShoppingCategory;
  existingId?: string;
  isBulkRestock?: boolean;
  selected: boolean;
}

const QUICK_PERIODIC_CHIPS: Array<{
  key: string;
  name: string;
  emoji: string;
  category: ShoppingCategory;
  isBulkRestock?: boolean;
}> = [
  {
    key: 'beni-dry',
    name: 'Pienso seco perro (NFTCane)',
    emoji: 'svg:perrarina',
    category: 'mascotas',
    isBulkRestock: true,
  },
  {
    key: 'beni-wet',
    name: 'Comida húmeda perro (Food for Joe)',
    emoji: 'svg:comida-humeda-perro',
    category: 'mascotas',
    isBulkRestock: true,
  },
  {
    key: 'poop-bags',
    name: 'Bolsas de caca',
    emoji: 'svg:bolsas-caca',
    category: 'mascotas',
  },
  {
    key: 'milk',
    name: 'Leche',
    emoji: '🥛',
    category: 'lacteos',
  },
  {
    key: 'eggs',
    name: 'Huevos',
    emoji: '🥚',
    category: 'lacteos',
  },
  {
    key: 'coffee',
    name: 'Café molido',
    emoji: 'svg:cafe-molido',
    category: 'despensa',
  },
  {
    key: 'toilet-paper',
    name: 'Papel higiénico',
    emoji: '🧻',
    category: 'limpieza',
    isBulkRestock: true,
  },
];

function normalizeKey(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanReceiptLine(line: string): string {
  return line
    .replace(/^\s*\d+\s*[x×*]\s*/i, '')
    .replace(/\s+\d{1,5}[.,]\d{2}\s*€?\s*$/i, '')
    .replace(/\s+€\s*\d{1,5}[.,]\d{2}\s*$/i, '')
    .replace(/\b\d{6,}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function SupermarketReceiptModal({
  open,
  onClose,
  initialDate,
  initialStore,
}: SupermarketReceiptModalProps) {
  const { locale, state, addShoppingItem, updateShoppingItem, pushToast } = useNexo();
  const isEn = locale === 'en';

  const [receiptDate, setReceiptDate] = useState(initialDate || todayISO());
  const [store, setStore] = useState(initialStore || '');
  const [rawText, setRawText] = useState('');
  const [candidates, setCandidates] = useState<DetectedCandidate[]>([]);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleClose = () => {
    if (photoUrl) {
      URL.revokeObjectURL(photoUrl);
      setPhotoUrl(null);
    }
    onClose();
  };

  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  const shoppingByNorm = useMemo(() => {
    const map = new Map<string, (typeof state.shopping)[number]>();
    for (const item of state.shopping) {
      map.set(normalizeKey(item.name), item);
    }
    return map;
  }, [state.shopping]);

  const resolveCandidate = (rawName: string, fallback?: Partial<DetectedCandidate>): DetectedCandidate | null => {
    const cleaned = cleanReceiptLine(rawName);
    const norm = normalizeKey(cleaned);
    if (norm.length < 2) return null;

    // 1. Coincidencia exacta o contenida con lista del hogar
    const exactExisting = shoppingByNorm.get(norm);
    if (exactExisting) {
      return {
        key: `shop:${exactExisting.id}`,
        name: exactExisting.name,
        emoji: exactExisting.emoji,
        category: exactExisting.category,
        existingId: exactExisting.id,
        isBulkRestock: exactExisting.isBulkRestock,
        selected: true,
      };
    }

    for (const item of state.shopping) {
      const itemNorm = normalizeKey(item.name);
      if (itemNorm.length >= 4 && (norm.includes(itemNorm) || itemNorm.includes(norm))) {
        return {
          key: `shop:${item.id}`,
          name: item.name,
          emoji: item.emoji,
          category: item.category,
          existingId: item.id,
          isBulkRestock: item.isBulkRestock,
          selected: true,
        };
      }
    }

    // 2. Coincidencia con catálogo base de Nexo
    let bestCat: (typeof DEFAULT_SHOPPING_CATALOG)[number] | null = null;
    let bestScore = 0;
    for (const cat of DEFAULT_SHOPPING_CATALOG) {
      const terms = [cat.name, ...(cat.tags ?? [])];
      for (const term of terms) {
        const tn = normalizeKey(term);
        if (tn.length < 3) continue;
        if (norm === tn) {
          bestCat = cat;
          bestScore = 1000;
          break;
        }
        if (norm.includes(tn) || (norm.length >= 4 && tn.includes(norm))) {
          const score = norm.includes(tn) ? 100 + tn.length : tn.length;
          if (score > bestScore) {
            bestScore = score;
            bestCat = cat;
          }
        }
      }
      if (bestScore === 1000) break;
    }

    if (bestCat) {
      const existingByCat = shoppingByNorm.get(normalizeKey(bestCat.name));
      return {
        key: existingByCat ? `shop:${existingByCat.id}` : `cat:${bestCat.clientId}`,
        name: existingByCat ? existingByCat.name : bestCat.name,
        emoji: bestCat.emoji,
        category: bestCat.category,
        existingId: existingByCat?.id,
        isBulkRestock: fallback?.isBulkRestock,
        selected: true,
      };
    }

    // 3. Heurística por iconos / tags
    const meta = suggestProductMeta(cleaned);
    return {
      key: `raw:${norm}`,
      name: fallback?.name || cleaned.charAt(0).toUpperCase() + cleaned.slice(1),
      emoji: fallback?.emoji || meta.emoji,
      category: fallback?.category || meta.category,
      isBulkRestock: fallback?.isBulkRestock,
      selected: true,
    };
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhotoUrl(URL.createObjectURL(file));
  };

  const handleDetectLines = () => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 2 && !/^(total|subtotal|iva|base|cambio|efectivo|tarjeta|gracias|cif|nif)/i.test(l));

    if (lines.length === 0) return;

    setCandidates((prev) => {
      const seen = new Set(prev.map((c) => c.key));
      const added: DetectedCandidate[] = [];
      for (const line of lines) {
        const cand = resolveCandidate(line);
        if (cand && !seen.has(cand.key)) {
          seen.add(cand.key);
          added.push(cand);
        }
      }
      return [...prev, ...added];
    });
  };

  const handleAddQuickChip = (chip: (typeof QUICK_PERIODIC_CHIPS)[number]) => {
    const cand = resolveCandidate(chip.name, {
      name: chip.name,
      emoji: chip.emoji,
      category: chip.category,
      isBulkRestock: chip.isBulkRestock,
    });
    if (!cand) return;
    setCandidates((prev) => {
      if (prev.some((c) => c.key === cand.key)) {
        return prev.map((c) => (c.key === cand.key ? { ...c, selected: !c.selected } : c));
      }
      return [cand, ...prev];
    });
  };

  const handleToggleCandidate = (key: string) => {
    setCandidates((prev) =>
      prev.map((c) => (c.key === key ? { ...c, selected: !c.selected } : c))
    );
  };

  const handleRemoveCandidate = (key: string) => {
    setCandidates((prev) => prev.filter((c) => c.key !== key));
  };

  const selectedCount = candidates.filter((c) => c.selected).length;

  const handleConfirm = () => {
    const chosen = candidates.filter((c) => c.selected);
    if (chosen.length === 0) return;
    const isoDate = receiptDate ? `${receiptDate}T12:00:00.000Z` : new Date().toISOString();
    const cleanStore = store.trim() || undefined;

    for (const item of chosen) {
      const existing = item.existingId
        ? state.shopping.find((s) => s.id === item.existingId)
        : shoppingByNorm.get(normalizeKey(item.name));

      if (existing) {
        const nextHistory = [...(existing.buyHistory ?? []), isoDate]
          .sort()
          .slice(-12);
        const nextAvg = calculateAvgIntervalDays(nextHistory) ?? existing.avgIntervalDays;
        updateShoppingItem(existing.id, {
          buyCount: (existing.buyCount ?? 0) + 1,
          lastBoughtAt: isoDate,
          buyHistory: nextHistory,
          avgIntervalDays: nextAvg,
          store: cleanStore ?? existing.store,
          isBulkRestock: item.isBulkRestock ?? existing.isBulkRestock,
        });
      } else {
        addShoppingItem({
          name: item.name,
          emoji: item.emoji,
          category: item.category,
          inCart: false,
          store: cleanStore,
          isBulkRestock: item.isBulkRestock,
          buyCount: 1,
          lastBoughtAt: isoDate,
          buyHistory: [isoDate],
        });
      }
    }

    pushToast(
      isEn
        ? `${chosen.length} item${chosen.length === 1 ? '' : 's'} logged to Market history`
        : `${chosen.length} producto${chosen.length === 1 ? '' : 's'} guardado${chosen.length === 1 ? '' : 's'} en Mercado`,
      { emoji: '🧾', tone: 'success' }
    );
    setRawText('');
    setCandidates([]);
    if (photoUrl) {
      URL.revokeObjectURL(photoUrl);
      setPhotoUrl(null);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEn ? 'Receipt → Market history' : 'Ticket → Historial de Mercado'}
      subtitle={
        isEn
          ? '100% local. Photos are never uploaded — log products to improve periodic restock suggestions.'
          : '100% local. La foto no se sube a ningún servidor — mejora tus sugerencias periódicas.'
      }
    >
      <div className="space-y-4">
        {/* Fecha y tienda */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-bold text-ink-soft dark:text-night-muted block mb-1">
              {isEn ? 'Purchase date' : 'Fecha de compra'}
            </label>
            <input
              type="date"
              value={receiptDate}
              onChange={(e) => setReceiptDate(e.target.value)}
              className="w-full h-10 px-3 rounded-2xl border border-line dark:border-night-line bg-white dark:bg-night-elevated text-[12.5px] font-semibold text-ink dark:text-night-ink"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-ink-soft dark:text-night-muted block mb-1">
              {isEn ? 'Store' : 'Comercio'}
            </label>
            <input
              type="text"
              value={store}
              onChange={(e) => setStore(e.target.value)}
              placeholder="Mercadona, Costco…"
              className="w-full h-10 px-3 rounded-2xl border border-line dark:border-night-line bg-white dark:bg-night-elevated text-[12.5px] font-semibold text-ink dark:text-night-ink"
            />
          </div>
        </div>

        {/* Foto local opcional para mirar líneas */}
        <div className="rounded-2xl bg-cream-deep/60 dark:bg-night-elevated/70 border border-dashed border-line dark:border-night-line p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-ink dark:text-night-ink flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-terracotta" />
              {isEn ? 'Receipt photo (local preview only)' : 'Foto del ticket (solo vista local)'}
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 px-3 rounded-full bg-white dark:bg-night border border-line dark:border-night-line text-[11.5px] font-bold text-ink dark:text-night-ink nexo-tactile"
            >
              {photoUrl ? (isEn ? 'Change' : 'Cambiar') : isEn ? 'Attach' : 'Adjuntar'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoChange}
            />
          </div>
          {photoUrl && (
            <div className="relative rounded-xl overflow-hidden border border-line dark:border-night-line max-h-44">
              <img
                src={photoUrl}
                alt={isEn ? 'Receipt preview' : 'Vista previa del ticket'}
                className="w-full max-h-44 object-contain bg-white dark:bg-night"
              />
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(photoUrl);
                  setPhotoUrl(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                aria-label={tCleanLabel(isEn)}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-ink/80 text-white flex items-center justify-center"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Chips rápidos periódicos (siempre incluye Beni seco y húmedo) */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
            {isEn ? 'Quick periodic essentials (tap to add)' : 'Periódicos rápidos (toca para marcar)'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PERIODIC_CHIPS.map((chip) => {
              const active = candidates.some(
                (c) =>
                  c.selected &&
                  (c.name.toLowerCase() === chip.name.toLowerCase() || c.emoji === chip.emoji)
              );
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => handleAddQuickChip(chip)}
                  className={`h-8 pl-1.5 pr-2.5 rounded-full border text-[11.5px] font-bold flex items-center gap-1.5 nexo-tactile ${
                    active
                      ? 'bg-sage-soft dark:bg-sage/25 border-sage text-sage dark:text-sage-light'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-night-ink'
                  }`}
                >
                  <ProductGlyph value={chip.emoji} size={20} />
                  <span className="truncate max-w-[180px]">{chip.name}</span>
                  {active ? <Check className="w-3 h-3 shrink-0" /> : <Plus className="w-3 h-3 shrink-0 opacity-60" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pegar líneas del ticket */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted flex items-center gap-1.5">
            <ReceiptText className="w-3.5 h-3.5" />
            {isEn ? 'Paste receipt lines (1 product per line)' : 'Pega líneas del ticket (1 producto por línea)'}
          </label>
          <textarea
            rows={4}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={
              isEn
                ? '2x Leche entera 1,98\nPienso NFTCane Beni\nFood for Joe sobre\nHuevos camperos 3,15'
                : '2x Leche entera 1,98\nPienso NFTCane Beni\nFood for Joe sobre\nHuevos camperos 3,15'
            }
            className="w-full p-3 rounded-2xl border border-line dark:border-night-line bg-white dark:bg-night-elevated text-[12.5px] text-ink dark:text-night-ink focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
          <button
            type="button"
            onClick={handleDetectLines}
            disabled={!rawText.trim()}
            className="w-full h-9 rounded-full bg-amber-soft dark:bg-amber/20 text-amber dark:text-amber-light border border-amber/30 text-[12px] font-bold flex items-center justify-center gap-1.5 disabled:opacity-45 nexo-tactile"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isEn ? 'Detect products locally' : 'Detectar productos en local'}
          </button>
        </div>

        {/* Lista editable de candidatos detectados */}
        {candidates.length > 0 && (
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
              {isEn ? `Selected (${selectedCount}/${candidates.length})` : `Seleccionados (${selectedCount}/${candidates.length})`}
            </p>
            {candidates.map((cand) => (
              <div
                key={cand.key}
                className={`p-2.5 rounded-2xl border flex items-center gap-2.5 transition-colors ${
                  cand.selected
                    ? 'bg-white dark:bg-night-elevated border-sage/45'
                    : 'bg-cream-deep/40 dark:bg-night/40 border-line/60 dark:border-night-line opacity-60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleToggleCandidate(cand.key)}
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                    cand.selected
                      ? 'bg-sage border-sage text-white'
                      : 'border-line dark:border-night-line bg-white dark:bg-night'
                  }`}
                  aria-label={cand.name}
                >
                  {cand.selected && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                </button>
                <ProductGlyph value={cand.emoji} size={26} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-bold text-ink dark:text-night-ink truncate">
                    {cand.name}
                  </p>
                  <p className="text-[10.5px] text-ink-soft dark:text-night-muted">
                    {cand.existingId
                      ? isEn
                        ? 'Updates existing purchase history'
                        : 'Actualiza historial existente'
                      : isEn
                      ? 'Creates catalog entry (not in cart)'
                      : 'Se añade al historial (fuera del carrito)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveCandidate(cand.key)}
                  className="p-1 rounded-full text-ink-soft hover:text-rose"
                  aria-label={isEn ? 'Remove' : 'Quitar'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="h-10 px-4 rounded-full border border-line dark:border-night-line text-[12.5px] font-bold text-ink-soft dark:text-night-muted"
          >
            {isEn ? 'Cancel' : 'Cancelar'}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={selectedCount === 0}
            className="h-10 px-4 rounded-full bg-sage text-white text-[12.5px] font-bold disabled:opacity-45 nexo-tactile"
          >
            {isEn
              ? `Log to Market (${selectedCount})`
              : `Registrar en historial (${selectedCount})`}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function tCleanLabel(isEn: boolean): string {
  return isEn ? 'Remove photo' : 'Quitar foto';
}
