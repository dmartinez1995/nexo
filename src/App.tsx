import { useCallback, useState } from 'react';
import { BottomNav } from './components/layout/BottomNav';
import { Header } from './components/layout/Header';
import { ToastHost } from './components/layout/ToastHost';
import { NexoProvider } from './context/NexoContext';
import { useNexo } from './context/useNexo';
import { CasaPage } from './pages/CasaPage';
import { InicioPage } from './pages/InicioPage';
import { NosotrosPage } from './pages/NosotrosPage';
import { PlanesPage } from './pages/PlanesPage';
import type { CasaSubTab, MainTab } from './types/nexo';

function AppShell() {
  const { state } = useNexo();
  const [activeTab, setActiveTab] = useState<MainTab>('inicio');
  const [casaSubTab, setCasaSubTab] = useState<CasaSubTab>('compra');

  const cartCount = state.shopping.filter((item) => item.inCart).length;

  const navigateToCasa = useCallback((sub: CasaSubTab) => {
    setCasaSubTab(sub);
    setActiveTab('casa');
  }, []);

  return (
    <div className="min-h-dvh w-full max-w-[430px] mx-auto bg-cream dark:bg-night shadow-[0_0_50px_rgba(31,29,27,0.08)] dark:shadow-[0_0_60px_rgba(0,0,0,0.45)] flex flex-col relative overflow-x-hidden">
      <Header activeTab={activeTab} />
      <ToastHost />

      <main className="flex-1 px-4 pt-4 pb-28">
        {activeTab === 'inicio' && (
          <InicioPage onNavigateTab={setActiveTab} onNavigateCasa={navigateToCasa} />
        )}
        {activeTab === 'casa' && (
          <CasaPage subTab={casaSubTab} onSubTabChange={setCasaSubTab} />
        )}
        {activeTab === 'planes' && <PlanesPage />}
        {activeTab === 'nosotros' && <NosotrosPage />}
      </main>

      <BottomNav activeTab={activeTab} onChange={setActiveTab} cartCount={cartCount} />
    </div>
  );
}

export default function App() {
  return (
    <NexoProvider>
      <AppShell />
    </NexoProvider>
  );
}
