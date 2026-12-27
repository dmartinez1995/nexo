import { useState } from 'react';
import { Baby, PawPrint, Plus, ShoppingBag, X } from 'lucide-react';
import { useNexo } from '../../context/useNexo';

export function HouseholdSettingsCard() {
  const { locale, state, updateHousehold, seedStarterItemsForCategory, addCareTask } = useNexo();
  const isEn = locale === 'en';
  const hh = state.household;

  const [petName, setPetName] = useState('');
  const [kidName, setKidName] = useState('');

  const handleTogglePets = (checked: boolean) => {
    updateHousehold({ hasPets: checked, configured: true });
    if (checked && hh.pets.length === 0) {
      seedStarterItemsForCategory('mascotas');
    }
  };

  const handleToggleKids = (checked: boolean) => {
    updateHousehold({ hasKids: checked, configured: true });
    if (checked && hh.kids.length === 0) {
      seedStarterItemsForCategory('bebes');
    }
  };

  const handleAddPet = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = petName.trim();
    if (!clean) return;
    updateHousehold({
      hasPets: true,
      configured: true,
      pets: [...hh.pets, { id: `pet-${Date.now()}`, name: clean, emoji: '🐶', kind: 'perro' }],
    });
    addCareTask({
      title: isEn ? `Feed ${clean}` : `Comida de ${clean}`,
      emoji: '🥣',
      targetType: 'pet',
      targetName: clean,
      timeLabel: '08:30',
    });
    seedStarterItemsForCategory('mascotas', clean);
    setPetName('');
  };

  const handleRemovePet = (id: string) => {
    const next = hh.pets.filter((p) => p.id !== id);
    updateHousehold({ pets: next, hasPets: next.length > 0 });
  };

  const handleAddKid = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = kidName.trim();
    if (!clean) return;
    updateHousehold({
      hasKids: true,
      configured: true,
      kids: [...hh.kids, { id: `kid-${Date.now()}`, name: clean, emoji: '👶', kind: 'bebe' }],
    });
    addCareTask({
      title: isEn ? `Check diapers / bottle (${clean})` : `Revisar pañales / biberón (${clean})`,
      emoji: '🍼',
      targetType: 'kid',
      targetName: clean,
    });
    seedStarterItemsForCategory('bebes', clean);
    setKidName('');
  };

  const handleRemoveKid = (id: string) => {
    const next = hh.kids.filter((k) => k.id !== id);
    updateHousehold({ kids: next, hasKids: next.length > 0 });
  };

  return (
    <section
      id="household-settings-card"
      className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-4"
    >
      <div>
        <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
          <PawPrint className="w-4 h-4 text-sky" />
          {isEn ? 'Family, Baby & Pets' : 'Familia, Bebés y Mascotas'}
        </h3>
        <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95] mt-0.5">
          {isEn
            ? 'Adapts reminders on Home and quick grocery items.'
            : 'Adapta los recordatorios de Inicio y productos sugeridos del Mercado.'}
        </p>
      </div>

      {/* Mascotas */}
      <div className="rounded-2xl bg-sky-soft/60 dark:bg-sky/10 border border-sky/20 p-3.5 space-y-2.5">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="text-[13px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-1.5">
            <PawPrint className="w-4 h-4 text-sky" />
            {isEn ? 'We have pets' : 'Tenemos mascotas'}
          </span>
          <input
            type="checkbox"
            checked={hh.hasPets}
            onChange={(e) => handleTogglePets(e.target.checked)}
            className="w-5 h-5 accent-sky"
          />
        </label>

        {hh.hasPets && (
          <div className="space-y-2">
            {hh.pets.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {hh.pets.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] font-bold text-ink dark:text-[#F4EFEA]"
                  >
                    {p.emoji} {p.name}
                    <button
                      type="button"
                      onClick={() => handleRemovePet(p.id)}
                      aria-label={`Quitar ${p.name}`}
                      className="text-ink-soft hover:text-rose ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <form onSubmit={handleAddPet} className="flex gap-2">
              <input
                type="text"
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder={isEn ? 'Add pet name...' : 'Añadir mascota (ej: Benito)'}
                className="flex-1 h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
              />
              <button
                type="submit"
                aria-label="Añadir mascota"
                className="w-9 h-9 rounded-xl bg-sky text-white flex items-center justify-center shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <button
              type="button"
              onClick={() => seedStarterItemsForCategory('mascotas', hh.pets[0]?.name)}
              className="text-[11px] font-bold text-sky flex items-center gap-1 hover:underline"
            >
              <ShoppingBag className="w-3 h-3" />
              {isEn ? 'Add pet staples to list' : 'Agregar básicos de mascota al mercado'}
            </button>
          </div>
        )}
      </div>

      {/* Bebés / Hijos */}
      <div className="rounded-2xl bg-amber-soft/65 dark:bg-amber/10 border border-amber/25 p-3.5 space-y-2.5">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="text-[13px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-1.5">
            <Baby className="w-4 h-4 text-[#B67A19] dark:text-[#F2C97D]" />
            {isEn ? 'We have baby / kids' : 'Tenemos bebés o hijos'}
          </span>
          <input
            type="checkbox"
            checked={hh.hasKids}
            onChange={(e) => handleToggleKids(e.target.checked)}
            className="w-5 h-5 accent-amber"
          />
        </label>

        {hh.hasKids && (
          <div className="space-y-2">
            {hh.kids.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {hh.kids.map((k) => (
                  <span
                    key={k.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] font-bold text-ink dark:text-[#F4EFEA]"
                  >
                    {k.emoji} {k.name}
                    <button
                      type="button"
                      onClick={() => handleRemoveKid(k.id)}
                      aria-label={`Quitar ${k.name}`}
                      className="text-ink-soft hover:text-rose ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <form onSubmit={handleAddKid} className="flex gap-2">
              <input
                type="text"
                value={kidName}
                onChange={(e) => setKidName(e.target.value)}
                placeholder={isEn ? 'Add baby / kid name...' : 'Añadir nombre...'}
                className="flex-1 h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
              />
              <button
                type="submit"
                aria-label="Añadir bebé o hijo"
                className="w-9 h-9 rounded-xl bg-amber text-white flex items-center justify-center shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <button
              type="button"
              onClick={() => seedStarterItemsForCategory('bebes', hh.kids[0]?.name)}
              className="text-[11px] font-bold text-[#9E6B18] dark:text-[#F2C97D] flex items-center gap-1 hover:underline"
            >
              <ShoppingBag className="w-3 h-3" />
              {isEn ? 'Add baby staples to list' : 'Agregar básicos de bebé al mercado'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
