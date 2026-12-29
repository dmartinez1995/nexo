import { useState } from 'react';
import { FavoritesView } from '../components/nosotros/FavoritesView';
import { MatchDeck } from '../components/nosotros/MatchDeck';
import { SettingsView } from '../components/nosotros/SettingsView';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { useNexo } from '../context/useNexo';
import type { NosotrosSubTab } from '../types/nexo';

interface NosotrosPageProps {
  subTab?: NosotrosSubTab;
  onSubTabChange?: (sub: NosotrosSubTab) => void;
}

export function NosotrosPage({ subTab: controlledSubTab, onSubTabChange }: NosotrosPageProps) {
  const { t, state } = useNexo();
  const [internalSubTab, setInternalSubTab] = useState<NosotrosSubTab>('match');

  const subTab = controlledSubTab ?? internalSubTab;
  const setSubTab = onSubTabChange ?? setInternalSubTab;

  const matchCount = state.matchIdeas.filter(
    (m) => m.votes.A === 'like' && m.votes.B === 'like'
  ).length;

  return (
    <div className="space-y-4">
      <SegmentedControl<NosotrosSubTab>
        ariaLabel={t.header.nosotros.title}
        value={subTab}
        onChange={setSubTab}
        options={[
          { id: 'match', label: t.nosotros.tabMatch, badge: matchCount },
          { id: 'favoritos', label: t.nosotros.tabFavoritos },
          { id: 'ajustes', label: t.nosotros.tabAjustes },
        ]}
      />

      {subTab === 'match' && <MatchDeck />}
      {subTab === 'favoritos' && <FavoritesView />}
      {subTab === 'ajustes' && <SettingsView />}
    </div>
  );
}
