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
  const { t, state } = useNexo();
  const cartCount = state.shopping.filter((i) => i.inCart).length;
  const showFinance = state.settings.finance.showFinanceTab !== false;

  if (!showFinance) {
    return (
      <div className="space-y-4">
        <ShoppingView />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SegmentedControl<CasaSubTab>
        ariaLabel={t.header.casa.title}
        value={subTab}
        onChange={onSubTabChange}
        options={[
          { id: 'compra', label: t.casa.tabCompra, badge: cartCount },
          { id: 'finanzas', label: t.casa.tabFinanzas },
        ]}
      />

      {subTab === 'compra' ? <ShoppingView /> : <FinancesView />}
    </div>
  );
}
