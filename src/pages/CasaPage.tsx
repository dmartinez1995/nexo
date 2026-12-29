import { ShoppingView } from '../components/casa/ShoppingView';
import type { CasaSubTab } from '../types/nexo';

interface CasaPageProps {
  subTab?: CasaSubTab;
  onSubTabChange?: (sub: CasaSubTab) => void;
}

export function CasaPage(_props: CasaPageProps) {
  return (
    <div className="space-y-4">
      <ShoppingView />
    </div>
  );
}
