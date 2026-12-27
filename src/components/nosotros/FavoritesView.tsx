import { useState } from 'react';
import { Gift, Plus, Shirt, Utensils, X, AlertCircle, Footprints } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { UserId } from '../../types/nexo';

export function FavoritesView() {
  const { state, updateUserFavorites } = useNexo();
  const [selectedUserId, setSelectedUserId] = useState<UserId>(state.activeUserId === 'A' ? 'B' : 'A');
  const [newGift, setNewGift] = useState('');

  const user = state.users[selectedUserId];
  const fav = user.favorites;

  const [editing, setEditing] = useState(false);
  const [clothingSize, setClothingSize] = useState(fav.clothingSize);
  const [shoeSize, setShoeSize] = useState(fav.shoeSize);
  const [deliveryOrder, setDeliveryOrder] = useState(fav.deliveryOrder);
  const [allergiesAndPrefs, setAllergiesAndPrefs] = useState(fav.allergiesAndPrefs);

  const switchProfile = (uid: UserId) => {
    setSelectedUserId(uid);
    const nextFav = state.users[uid].favorites;
    setClothingSize(nextFav.clothingSize);
    setShoeSize(nextFav.shoeSize);
    setDeliveryOrder(nextFav.deliveryOrder);
    setAllergiesAndPrefs(nextFav.allergiesAndPrefs);
    setEditing(false);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserFavorites(selectedUserId, {
      clothingSize: clothingSize.trim(),
      shoeSize: shoeSize.trim(),
      deliveryOrder: deliveryOrder.trim(),
      allergiesAndPrefs: allergiesAndPrefs.trim(),
    });
    setEditing(false);
  };

  const handleAddGift = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newGift.trim();
    if (!clean) return;
    updateUserFavorites(selectedUserId, {
      giftIdeas: [clean, ...fav.giftIdeas],
    });
    setNewGift('');
  };

  const handleRemoveGift = (index: number) => {
    updateUserFavorites(selectedUserId, {
      giftIdeas: fav.giftIdeas.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-4">
      {/* Selector de perfil */}
      <div className="grid grid-cols-2 gap-2">
        {(['A', 'B'] as UserId[]).map((uid) => {
          const u = state.users[uid];
          const active = selectedUserId === uid;
          return (
            <button
              key={uid}
              type="button"
              onClick={() => switchProfile(uid)}
              className={`h-12 rounded-2xl border flex items-center justify-center gap-2 text-[13.5px] font-bold transition-all ${
                active
                  ? 'text-white border-transparent shadow-xs'
                  : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink dark:text-[#F4EFEA]'
              }`}
              style={active ? { backgroundColor: u.accentColor } : undefined}
            >
              <span className="text-[18px]">{u.avatarEmoji}</span>
              <span>{u.name}</span>
            </button>
          );
        })}
      </div>

      {/* Datos útiles */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA]">
            Ficha de {user.name}
          </h3>
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setClothingSize(fav.clothingSize);
                setShoeSize(fav.shoeSize);
                setDeliveryOrder(fav.deliveryOrder);
                setAllergiesAndPrefs(fav.allergiesAndPrefs);
                setEditing(true);
              }}
              className="text-[12px] font-bold text-terracotta px-2.5 py-1 rounded-full bg-terracotta-soft dark:bg-terracotta/20"
            >
              Editar
            </button>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">Talla de ropa</label>
              <input
                type="text"
                value={clothingSize}
                onChange={(e) => setClothingSize(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">Talla de zapatillas</label>
              <input
                type="text"
                value={shoeSize}
                onChange={(e) => setShoeSize(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">Pedido habitual a domicilio</label>
              <textarea
                rows={2}
                value={deliveryOrder}
                onChange={(e) => setDeliveryOrder(e.target.value)}
                className="w-full p-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA] resize-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">Alergias y preferencias</label>
              <textarea
                rows={2}
                value={allergiesAndPrefs}
                onChange={(e) => setAllergiesAndPrefs(e.target.value)}
                className="w-full p-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA] resize-none"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="flex-1 h-10 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-semibold text-[13px]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 h-10 rounded-xl bg-terracotta text-white font-bold text-[13px]"
              >
                Guardar
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft mb-1">
                  <Shirt className="w-3.5 h-3.5" /> Ropa
                </div>
                <p className="text-[12.5px] font-bold text-ink dark:text-[#F4EFEA] leading-snug">
                  {fav.clothingSize || '—'}
                </p>
              </div>
              <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft mb-1">
                  <Footprints className="w-3.5 h-3.5" /> Zapatillas
                </div>
                <p className="text-[12.5px] font-bold text-ink dark:text-[#F4EFEA] leading-snug">
                  {fav.shoeSize || '—'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft mb-1">
                <Utensils className="w-3.5 h-3.5" /> Pedido habitual a domicilio
              </div>
              <p className="text-[13px] font-medium text-ink dark:text-[#F4EFEA] leading-relaxed">
                {fav.deliveryOrder || 'Sin especificar'}
              </p>
            </div>

            <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft mb-1">
                <AlertCircle className="w-3.5 h-3.5" /> Alergias y preferencias
              </div>
              <p className="text-[13px] font-medium text-ink dark:text-[#F4EFEA] leading-relaxed">
                {fav.allergiesAndPrefs || 'Ninguna indicada'}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Ideas de regalo mencionadas */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3 shadow-xs">
        <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
          <Gift className="w-4 h-4 text-amber" />
          Ideas de regalo para {user.name}
        </h3>

        <form onSubmit={handleAddGift} className="flex gap-2">
          <input
            type="text"
            value={newGift}
            onChange={(e) => setNewGift(e.target.value)}
            placeholder="Apunta algo que haya mencionado..."
            className="flex-1 h-10 px-3.5 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA]"
          />
          <button
            type="submit"
            aria-label="Añadir idea de regalo"
            className="w-10 h-10 rounded-xl bg-terracotta text-white flex items-center justify-center shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        {fav.giftIdeas.length === 0 ? (
          <p className="text-[12.5px] text-ink-soft text-center py-2">
            Todavía no hay ideas apuntadas.
          </p>
        ) : (
          <ul className="space-y-2">
            {fav.giftIdeas.map((gift, idx) => (
              <li
                key={`${gift}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-amber-soft/60 dark:bg-amber/15 text-[13px] font-medium text-ink dark:text-[#F4EFEA]"
              >
                <span className="truncate">🎁 {gift}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveGift(idx)}
                  aria-label="Eliminar idea"
                  className="text-ink-soft hover:text-rose p-0.5 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
