import { FinancesView } from '../components/casa/FinancesView';
import { ShoppingView } from '../components/casa/ShoppingView';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { useNexo } from '../context/useNexo';
import type { CasaSubTab } from '../types/nexo';

interface CasaPageProps {
  subTab: CasaSubTab;
  onSubTabChange: (sub: CasaSubTab) => void;
}

export function CasaPage({ subTab, onSubTabChange }: CasaPageProps) {
  const { state } = useNexo();
  const cartCount = state.shopping.filter((i) => i.inCart).length;

  return (
    <div className="space-y-4">
      <SegmentedControl<CasaSubTab>
        ariaLabel="Secciones de Casa"
        value={subTab}
        onChange={onSubTabChange}
        options={[
          { id: 'compra', label: 'Compra', badge: cartCount },
          { id: 'finanzas', label: 'Finanzas' },
        ]}
      />

      {subTab === 'compra' ? <ShoppingView /> : <FinancesView />}
    </div>
  );
}
