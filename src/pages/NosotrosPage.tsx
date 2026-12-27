import { useState } from 'react';
import { FavoritesView } from '../components/nosotros/FavoritesView';
import { MatchDeck } from '../components/nosotros/MatchDeck';
import { SettingsView } from '../components/nosotros/SettingsView';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { useNexo } from '../context/useNexo';
import type { NosotrosSubTab } from '../types/nexo';

export function NosotrosPage() {
  const { state } = useNexo();
  const [subTab, setSubTab] = useState<NosotrosSubTab>('match');

  const matchCount = state.matchIdeas.filter(
    (m) => m.votes.A === 'like' && m.votes.B === 'like'
  ).length;

  return (
    <div className="space-y-4">
      <SegmentedControl<NosotrosSubTab>
        ariaLabel="Secciones de Nosotros"
        value={subTab}
        onChange={setSubTab}
        options={[
          { id: 'match', label: 'Match', badge: matchCount },
          { id: 'favoritos', label: 'Favoritos' },
          { id: 'ajustes', label: 'Ajustes' },
        ]}
      />

      {subTab === 'match' && <MatchDeck />}
      {subTab === 'favoritos' && <FavoritesView />}
      {subTab === 'ajustes' && <SettingsView />}
    </div>
  );
}
