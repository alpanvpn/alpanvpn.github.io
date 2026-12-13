import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Preloader } from './components/Preloader';
import { StarfieldBackground } from './components/StarfieldBackground';
import { LandingPage } from './components/LandingPage';
import { type DashboardTab } from './components/DashboardPage';
import { accountService, type AlpanAccountState } from './services/accountService';
import { ALPAN_CONFIG, type PricingTier } from './data/alpanData';
import { auth } from './firebase';

const AuthPage = lazy(() =>
  import('./components/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const DashboardPage = lazy(() =>
  import('./components/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);

interface ParsedRoute {
  path: '/' | '/login' | '/dashboard';
  params: URLSearchParams;
}

function parseHashRoute(): ParsedRoute {
  const rawHash = window.location.hash || '#/';
  const stripped = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
  const [rawPath, rawQuery] = stripped.split('?');
  const params = new URLSearchParams(rawQuery || '');

  if (rawPath === '/login') return { path: '/login', params };
  if (rawPath === '/dashboard') return { path: '/dashboard', params };
  return { path: '/', params };
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-black px-4 text-white">
          <div className="liquid-glass max-w-md rounded-2xl p-6 text-center">
            <h2 className="font-display text-xl font-bold">Ошибка приложения</h2>
            <p className="mt-2 text-xs text-white/70">
              Не удалось загрузить данные кабинета. Попробуйте обновить страницу или войти заново.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="liquid-glass-crimson mt-4 rounded-full px-6 py-2.5 text-sm font-bold text-white"
            >
              Перезагрузить
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [route, setRoute] = useState<ParsedRoute>(() => parseHashRoute());
  const [account, setAccount] = useState<AlpanAccountState | null>(null);
  const [pendingPlan, setPendingPlan] = useState<{
    planId: PricingTier['id'];
    devices: number;
  } | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    void accountService.consumeRedirectResult();
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      if (fbUser) {
        try {
          const loaded = await accountService.loadOrCreateAccount(fbUser, false);
          if (active) setAccount(loaded);
        } catch (err) {
          console.error('Failed to load Firestore account:', err);
        }
      } else {
        setAccount(null);
      }
      if (active) setAuthReady(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const navigate = useCallback((target: string) => {
    const normalized = target.startsWith('/') ? target : `/${target}`;
    window.location.hash = `#${normalized}`;
  }, []);

  const handleSelectPlan = useCallback(
    (tier: PricingTier, deviceCount: number) => {
      setPendingPlan({ planId: tier.id, devices: deviceCount });
      if (account?.isAuthenticated) {
        navigate(`/dashboard?tab=renew&plan=${tier.id}&devices=${deviceCount}`);
      } else {
        navigate(`/login?plan=${tier.id}&devices=${deviceCount}`);
      }
    },
    [account?.isAuthenticated, navigate]
  );

  const handlePreloaderReady = useCallback(() => {
    setPreloaderDone(true);
  }, []);

  useEffect(() => {
    const failsafe = window.setTimeout(() => {
      setPreloaderDone(true);
    }, 1250);
    return () => window.clearTimeout(failsafe);
  }, []);

  const dashboardTab = useMemo<DashboardTab>(() => {
    const t = route.params.get('tab') as DashboardTab | null;
    const valid: DashboardTab[] = [
      'subscription',
      'connect',
      'devices',
      'renew',
      'history',
      'referral',
      'support',
    ];
    return t && valid.includes(t) ? t : 'subscription';
  }, [route.params]);

  const planParam =
    (route.params.get('plan') as PricingTier['id'] | null) ||
    pendingPlan?.planId ||
    '3m';
  const devicesParamRaw = Number(route.params.get('devices'));
  const devicesParam =
    Number.isFinite(devicesParamRaw) && devicesParamRaw >= 3 && devicesParamRaw <= 10
      ? devicesParamRaw
      : pendingPlan?.devices;

  const isTrialIntent = route.params.get('trial') === '1';

  const isAuthenticated = Boolean(account?.isAuthenticated);

  const activeView = useMemo(() => {
    if (route.path === '/dashboard' && !isAuthenticated) {
      return '/login';
    }
    if (route.path === '/login' && isAuthenticated) {
      return '/dashboard';
    }
    return route.path;
  }, [route.path, isAuthenticated]);

  return (
    <AppErrorBoundary>
      <div className="relative min-h-screen w-full bg-black text-white">
        {!preloaderDone && <Preloader onReady={handlePreloaderReady} />}

        <StarfieldBackground />

        <div
          className={`transition-opacity duration-500 ${
            preloaderDone ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {activeView === '/' && (
            <LandingPage
              isAuthenticated={isAuthenticated}
              referralLink={account?.referral.link ?? ALPAN_CONFIG.botUrl}
              revealReady={preloaderDone}
              onNavigate={navigate}
              onSelectPlan={handleSelectPlan}
            />
          )}

          {activeView === '/login' && (
            <Suspense
              fallback={
                <div className="flex min-h-screen items-center justify-center text-sm text-white/70">
                  Загрузка входа…
                </div>
              }
            >
              <AuthPage
                isTrialIntent={isTrialIntent}
                onBack={() => navigate('/')}
                onSuccess={(nextState) => {
                  setAccount(nextState);
                  if (pendingPlan || route.params.get('plan')) {
                    navigate(
                      `/dashboard?tab=renew&plan=${planParam}${
                        devicesParam ? `&devices=${devicesParam}` : ''
                      }`
                    );
                  } else {
                    navigate('/dashboard');
                  }
                }}
              />
            </Suspense>
          )}

          {activeView === '/dashboard' && authReady && account && (
            <Suspense
              fallback={
                <div className="flex min-h-screen items-center justify-center text-sm text-white/70">
                  Загрузка личного кабинета…
                </div>
              }
            >
              <DashboardPage
                account={account}
                initialTab={dashboardTab}
                initialPlanId={planParam}
                initialDeviceCount={devicesParam}
                onUpdateAccount={setAccount}
                onLogout={async () => {
                  await accountService.logout();
                  setAccount(null);
                  navigate('/');
                }}
                onBackHome={() => navigate('/')}
              />
            </Suspense>
          )}
        </div>
      </div>
    </AppErrorBoundary>
  );
}

export default App;
