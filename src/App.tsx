import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { BottomNav } from './components/layout/BottomNav';
import { Header } from './components/layout/Header';
import { ToastHost } from './components/layout/ToastHost';
import { QuestionFlowModal } from './components/questions/QuestionFlowModal';
import { PrivacyLockGate } from './components/ui/PrivacyLockGate';
import { usePrivacyLock } from './hooks/usePrivacyLock';
import { NexoProvider } from './context/NexoContext';
import { useNexo } from './context/useNexo';
import { pickNextUnanswered } from './data/questionBank';
import { InicioPage } from './pages/InicioPage';
import { checkForApkUpdate, type ApkUpdateStatus } from './services/appUpdate';
import { isNativeApp } from './services/notifications';
import type { CasaSubTab, MainTab, NosotrosSubTab } from './types/nexo';

const AuthScreen = lazy(() =>
  import('./components/auth/AuthScreen').then((m) => ({ default: m.AuthScreen }))
);
const CasaPage = lazy(() =>
  import('./pages/CasaPage').then((m) => ({ default: m.CasaPage }))
);
const FinancesView = lazy(() =>
  import('./components/casa/FinancesView').then((m) => ({ default: m.FinancesView }))
);
const PlanesPage = lazy(() =>
  import('./pages/PlanesPage').then((m) => ({ default: m.PlanesPage }))
);
const NosotrosPage = lazy(() =>
  import('./pages/NosotrosPage').then((m) => ({ default: m.NosotrosPage }))
);

function TabLoadingFallback() {
  return (
    <div className="space-y-3 py-2" aria-busy="true" aria-label="Cargando">
      <div className="h-24 rounded-[28px] bg-cream-deep/65 dark:bg-night-elevated/65 animate-pulse" />
      <div className="h-40 rounded-[28px] bg-cream-deep/50 dark:bg-night-elevated/50 animate-pulse" />
    </div>
  );
}

function AppShell() {
  const { state, activeUser } = useNexo();
  const privacyLock = usePrivacyLock();
  const [activeTab, setActiveTab] = useState<MainTab>('inicio');
  const [nosotrosSubTab, setNosotrosSubTab] = useState<NosotrosSubTab>('match');
  const [apkUpdate, setApkUpdate] = useState<ApkUpdateStatus | null>(null);
  const [dismissedApkVer, setDismissedApkVer] = useState<string | null>(null);

  useEffect(() => {
    if (!isNativeApp()) return;
    let active = true;
    void checkForApkUpdate(false).then((status) => {
      if (active && status.hasUpdate) setApkUpdate(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const showFinance = state.settings.finance.showFinanceTab !== false;
  const cartCount = state.shopping.filter((item) => item.inCart).length;

  const navigateToCasa = useCallback(
    (sub: CasaSubTab) => {
      if (sub === 'finanzas' && showFinance) {
        setActiveTab('economia');
      } else {
        setActiveTab('casa');
      }
    },
    [showFinance]
  );

  const openSettings = useCallback(() => {
    setNosotrosSubTab('ajustes');
    setActiveTab('nosotros');
  }, []);

  const effectiveTab: MainTab = activeTab === 'economia' && !showFinance ? 'inicio' : activeTab;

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
        <Suspense
          fallback={
            <div className="min-h-dvh flex items-center justify-center bg-cream dark:bg-night">
              <div className="w-10 h-10 rounded-full border-2 border-terracotta/30 border-t-terracotta animate-spin" />
            </div>
          }
        >
          <AuthScreen />
        </Suspense>
      </>
    );
  }

  if (privacyLock.isLockedFullApp) {
    return (
      <>
        <ToastHost />
        <PrivacyLockGate
          mode="overlay"
          locked
          config={privacyLock.config}
          onUnlocked={privacyLock.unlock}
        />
      </>
    );
  }

  return (
    <div className="min-h-dvh w-full max-w-[460px] sm:max-w-[700px] lg:max-w-[880px] mx-auto bg-cream/75 dark:bg-[#141210]/80 sm:bg-cream/65 dark:sm:bg-[#141210]/70 sm:shadow-[0_0_60px_rgba(29,27,24,0.08)] dark:sm:shadow-[0_0_70px_rgba(0,0,0,0.48)] flex flex-col relative overflow-x-hidden">
      <Header activeTab={effectiveTab} onOpenSettings={openSettings} />
      {apkUpdate?.hasUpdate && apkUpdate.latestVersion !== dismissedApkVer && (
        <div className="safe-px pt-2">
          <div className="rounded-2xl bg-terracotta text-white px-3.5 py-2 flex items-center justify-between gap-2 text-[11.5px] font-bold shadow-sm">
            <span className="truncate">
              Nueva versión de Nexo APK disponible (v{apkUpdate.latestVersion})
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={apkUpdate.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-full bg-white text-terracotta font-extrabold"
              >
                Actualizar
              </a>
              <button
                type="button"
                aria-label="Cerrar aviso"
                onClick={() => setDismissedApkVer(apkUpdate.latestVersion)}
                className="text-white/85 hover:text-white px-1"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}
      <ToastHost />

      <main className="flex-1 safe-px pt-4 sm:pt-5 pb-32">
        {effectiveTab === 'inicio' && (
          <InicioPage onNavigateTab={setActiveTab} onNavigateCasa={navigateToCasa} />
        )}
        <Suspense fallback={<TabLoadingFallback />}>
          {effectiveTab === 'casa' && <CasaPage />}
          {effectiveTab === 'economia' && showFinance && <FinancesView />}
          {effectiveTab === 'planes' && <PlanesPage />}
          {effectiveTab === 'nosotros' && (
            <NosotrosPage subTab={nosotrosSubTab} onSubTabChange={setNosotrosSubTab} />
          )}
        </Suspense>
      </main>

      <BottomNav activeTab={effectiveTab} onChange={setActiveTab} cartCount={cartCount} />

      {needsOnboarding && (
        <QuestionFlowModal
          open={needsOnboarding}
          onClose={() => undefined}
          initialQuestion={onboardingInitialQuestion}
          mode="onboarding"
        />
      )}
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
