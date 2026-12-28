import { useCallback, useMemo, useState } from 'react';
import { AuthScreen } from './components/auth/AuthScreen';
import { BottomNav } from './components/layout/BottomNav';
import { Header } from './components/layout/Header';
import { ToastHost } from './components/layout/ToastHost';
import { QuestionFlowModal } from './components/questions/QuestionFlowModal';
import { NexoProvider } from './context/NexoContext';
import { useNexo } from './context/useNexo';
import { pickNextUnanswered } from './data/questionBank';
import { CasaPage } from './pages/CasaPage';
import { InicioPage } from './pages/InicioPage';
import { NosotrosPage } from './pages/NosotrosPage';
import { PlanesPage } from './pages/PlanesPage';
import type { CasaSubTab, MainTab } from './types/nexo';

function AppShell() {
  const { state, activeUser } = useNexo();
  const [activeTab, setActiveTab] = useState<MainTab>('inicio');
  const [casaSubTab, setCasaSubTab] = useState<CasaSubTab>('compra');

  const cartCount = state.shopping.filter((item) => item.inCart).length;

  const navigateToCasa = useCallback((sub: CasaSubTab) => {
    setCasaSubTab(sub);
    setActiveTab('casa');
  }, []);

  const needsOnboarding = state.auth.isAuthenticated && activeUser.onboardingDone === false;
  const onboardingInitialQuestion = useMemo(() => {
    if (!needsOnboarding) return null;
    const answered = new Set((state.questionAnswers[activeUser.id] ?? []).map((a) => a.questionId));
    return pickNextUnanswered(answered);
  }, [activeUser.id, needsOnboarding, state.questionAnswers]);

  if (!state.auth.isAuthenticated) {
    return (
      <>
        <ToastHost />
        <AuthScreen />
      </>
    );
  }

  return (
    <div className="min-h-dvh w-full max-w-[460px] sm:max-w-[700px] lg:max-w-[880px] mx-auto bg-cream/75 dark:bg-[#141210]/80 sm:bg-cream/65 dark:sm:bg-[#141210]/70 sm:shadow-[0_0_60px_rgba(29,27,24,0.08)] dark:sm:shadow-[0_0_70px_rgba(0,0,0,0.48)] flex flex-col relative overflow-x-hidden">
      <Header activeTab={activeTab} />
      <ToastHost />

      <main className="flex-1 safe-px pt-4 sm:pt-5 pb-32">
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

      <QuestionFlowModal
        open={needsOnboarding}
        onClose={() => undefined}
        initialQuestion={onboardingInitialQuestion}
        mode="onboarding"
      />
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
