import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Check,
  Copy,
  CreditCard,
  Download,
  History,
  Laptop,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  QrCode,
  Shield,
  Smartphone,
  Trash2,
  Tv,
  Users,
  X,
} from 'lucide-react';
import {
  ALPAN_CONFIG,
  PRICING_TIERS,
  calculateTierPricing,
  type PricingTier,
} from '../data/alpanData';
import {
  accountService,
  formatRuDate,
  getRemainingDays,
  type AlpanAccountState,
  type PaymentMethod,
} from '../services/accountService';

export type DashboardTab =
  | 'subscription'
  | 'connect'
  | 'devices'
  | 'renew'
  | 'history'
  | 'referral'
  | 'support';

interface DashboardPageProps {
  account: AlpanAccountState;
  initialTab?: DashboardTab;
  initialPlanId?: PricingTier['id'];
  initialDeviceCount?: number;
  onUpdateAccount: (next: AlpanAccountState) => void;
  onLogout: () => void;
  onBackHome: () => void;
}

const NAV_ITEMS: { id: DashboardTab; label: string; icon: React.ReactNode }[] = [
  { id: 'subscription', label: 'Подписка', icon: <Shield className="h-4 w-4" /> },
  { id: 'connect', label: 'Подключение', icon: <Smartphone className="h-4 w-4" /> },
  { id: 'devices', label: 'Устройства', icon: <Laptop className="h-4 w-4" /> },
  { id: 'renew', label: 'Продлить', icon: <CreditCard className="h-4 w-4" /> },
  { id: 'history', label: 'История и платежи', icon: <History className="h-4 w-4" /> },
  { id: 'referral', label: 'Пригласить друга', icon: <Users className="h-4 w-4" /> },
  { id: 'support', label: 'Поддержка', icon: <MessageCircle className="h-4 w-4" /> },
];

const PAYMENT_METHODS: PaymentMethod[] = ['СБП', 'Карта', 'Telegram Stars', 'Крипта'];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  account,
  initialTab = 'subscription',
  initialPlanId = '3m',
  initialDeviceCount,
  onUpdateAccount,
  onLogout,
  onBackHome,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Renew state
  const [selectedPlanId, setSelectedPlanId] = useState<PricingTier['id']>(initialPlanId);
  const [renewDevices, setRenewDevices] = useState<number>(
    initialDeviceCount ?? account.subscription.deviceLimit
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('СБП');

  // Promo input
  const [promoCode, setPromoCode] = useState('');

  const remainingDays = getRemainingDays(account.subscription.expiresAt);
  const expiresFormatted = formatRuDate(account.subscription.expiresAt);

  const selectedPlan =
    PRICING_TIERS.find((p) => p.id === selectedPlanId) ?? PRICING_TIERS[1];
  const renewCalc = useMemo(
    () => calculateTierPricing(selectedPlan, renewDevices),
    [selectedPlan, renewDevices]
  );

  const projectedExpiryDate = useMemo(() => {
    const baseMs = Math.max(Date.now(), new Date(account.subscription.expiresAt).getTime());
    const addedMs = renewCalc.totalMonths * 30 * 86400_000;
    return formatRuDate(new Date(baseMs + addedMs).toISOString());
  }, [account.subscription.expiresAt, renewCalc.totalMonths]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const copyText = (value: string, successMessage: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    showToast(successMessage);
  };

  const handleClientDeepLink = (app: 'Happ' | 'INCY') => {
    const encoded = encodeURIComponent(account.subscription.subscriptionKey);
    const scheme = app === 'Happ' ? `happ://add/${encoded}` : `incy://import/${encoded}`;
    copyText(
      account.subscription.subscriptionKey,
      `Ссылка для ${app} подготовлена и ключ скопирован`
    );
    const a = document.createElement('a');
    a.href = scheme;
    a.click();
  };

  const handleUnlinkDevice = async (deviceId: string) => {
    try {
      const next = await accountService.unlinkDevice(account, deviceId);
      onUpdateAccount(next);
      showToast('Устройство отвязано — слот освобождён');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка отвязки устройства');
    }
  };

  const handleAddSlot = async () => {
    if (account.subscription.deviceLimit >= 10) {
      showToast('Достигнут максимум 10 устройств на аккаунт');
      return;
    }
    try {
      const next = await accountService.addDeviceSlot(account);
      onUpdateAccount(next);
      setRenewDevices(next.subscription.deviceLimit);
      showToast('Добавлен +1 слот устройства (67 ₽/мес)');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Не удалось добавить слот');
    }
  };

  const handlePayRenew = async () => {
    try {
      const next = await accountService.renewSubscription(
        account,
        selectedPlan.title,
        renewCalc.totalMonths,
        renewCalc.totalPrice,
        paymentMethod
      );
      onUpdateAccount(next);
      showToast(
        `Подписка продлена на ${renewCalc.totalMonths} мес. (${paymentMethod})`
      );
      setActiveTab('subscription');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка продления подписки');
    }
  };

  const handlePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await accountService.redeemPromoCode(account, promoCode);
      onUpdateAccount(res.state);
      setPromoCode('');
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка промокода');
    }
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between gap-6">
      <div>
        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-gradient-to-br from-[#FF1644] to-[#8A001D]">
              <img
                src={ALPAN_CONFIG.logoPath}
                alt="ALPAN"
                className="h-5 w-5 object-contain brightness-0 invert"
              />
            </span>
            <span className="font-display text-lg font-extrabold text-white">ALPAN</span>
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs font-medium text-white/70 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Сайт</span>
          </button>
        </div>

        <nav className="mt-6 space-y-1.5" aria-label="Разделы личного кабинета">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileDrawerOpen(false);
                }}
                className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm font-bold transition ${
                  active
                    ? 'liquid-glass-crimson text-white'
                    : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Нижняя карточка профиля + статус синхронизации с ботом */}
      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
          Синхронизировано с ботом {ALPAN_CONFIG.botHandle}
        </div>

        <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-extrabold text-white">
                {account.user.displayName}
              </div>
              <div className="truncate text-xs text-white/55">
                {account.user.handle} · ID {account.user.id}
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/70 transition hover:border-red-400/40 hover:text-red-300"
              title="Выйти из аккаунта"
              aria-label="Выйти из аккаунта"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative z-10 min-h-screen px-3 py-4 sm:px-6 sm:py-8">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl border border-emerald-400/35 bg-black/90 px-5 py-3 text-sm font-semibold text-white shadow-2xl backdrop-blur-xl">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Mobile Top Bar & Horizontal Tabs */}
      <div className="mx-auto mb-4 max-w-[1140px] lg:hidden">
        <div className="liquid-glass flex items-center justify-between rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white"
              aria-label="Меню кабинета"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="font-display text-base font-extrabold text-white">
                Личный кабинет
              </div>
              <div className="text-[11px] text-emerald-300">
                Синхронизировано с {ALPAN_CONFIG.botHandle}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[40px] rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-bold text-white"
          >
            На сайт
          </button>
        </div>

        {/* Mobile scrollable quick tabs */}
        <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-bold whitespace-nowrap transition ${
                  active
                    ? 'liquid-glass-crimson text-white'
                    : 'border border-white/12 bg-white/[0.04] text-white/75'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="h-full w-80 max-w-[85vw] border-r border-white/15 bg-[#0a0305] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white"
                aria-label="Закрыть меню"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Desktop + Mobile Layout */}
      <div className="mx-auto grid max-w-[1140px] gap-6 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="liquid-glass hidden rounded-[22px] p-4 lg:col-span-3 lg:block">
          {renderSidebarContent()}
        </aside>

        {/* Main Content Viewport */}
        <main className="space-y-6 lg:col-span-9">
          {/* 1. ВКЛАДКА ПОДПИСКА */}
          {activeTab === 'subscription' && (
            <div className="space-y-6">
              <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      <span>Активна</span>
                    </div>
                    <h1 className="font-display mt-3 text-3xl font-extrabold text-white sm:text-4xl">
                      Осталось{' '}
                      <span className="tabular-nums text-[#FF4D72]">
                        {remainingDays} дней
                      </span>
                    </h1>
                    <p className="mt-2 text-sm text-white/70 sm:text-base">
                      Действует до <strong className="text-white">{expiresFormatted}</strong>{' '}
                      · Тариф «{account.subscription.planLabel}»
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('renew')}
                    className="liquid-glass-crimson min-h-[52px] shrink-0 rounded-2xl px-8 py-3.5 text-base font-extrabold text-white transition hover:-translate-y-0.5"
                  >
                    Продлить
                  </button>
                </div>

                <div className="mt-7 grid gap-3 border-t border-white/10 pt-6 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs text-white/55">Лимит устройств</div>
                    <div className="tabular-nums mt-1 text-xl font-extrabold text-white">
                      {account.devices.length} из {account.subscription.deviceLimit}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs text-white/55">Использовано трафика</div>
                    <div className="tabular-nums mt-1 text-xl font-extrabold text-white">
                      {account.subscription.trafficUsedTb} / ∞
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs text-white/55">Синхронизация</div>
                    <div className="mt-1 text-sm font-bold text-emerald-300">
                      {ALPAN_CONFIG.botHandle}
                    </div>
                  </div>
                </div>
              </div>

              {/* Быстрое подключение и устройства на главном экране кабинета */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="liquid-glass rounded-[20px] p-5">
                  <h2 className="font-display text-xl font-extrabold text-white">
                    Быстрое подключение
                  </h2>
                  <p className="mt-1 text-xs text-white/60">
                    Нажмите кнопку, чтобы импортировать подписку в клиент в 1 тап.
                  </p>
                  <div className="mt-5 grid gap-3">
                    <button
                      type="button"
                      onClick={() => handleClientDeepLink('Happ')}
                      className="liquid-glass-crimson flex min-h-[50px] w-full items-center justify-between rounded-2xl px-5 text-sm font-extrabold text-white"
                    >
                      <span>Подключить в Happ</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClientDeepLink('INCY')}
                      className="flex min-h-[50px] w-full items-center justify-between rounded-2xl border border-white/15 bg-white/5 px-5 text-sm font-extrabold text-white hover:border-white/30"
                    >
                      <span>Подключить в INCY</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('connect')}
                      className="min-h-[44px] text-left text-xs font-bold text-[#FF6B8B] hover:underline"
                    >
                      Ключ подписки, QR-код и ссылки на приложения →
                    </button>
                  </div>
                </div>

                <div className="liquid-glass flex flex-col justify-between rounded-[20px] p-5">
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-white">
                      Активировать промокод
                    </h2>
                    <p className="mt-1 text-xs text-white/60">
                      Попробуйте <span className="tabular-nums text-white">ALPAN5</span>{' '}
                      или <span className="tabular-nums text-white">ALPAN2026</span>.
                    </p>
                  </div>
                  <form onSubmit={handlePromoSubmit} className="mt-5 flex gap-2.5">
                    <input
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      placeholder="Введите промокод"
                      className="tabular-nums min-h-[48px] min-w-0 flex-1 rounded-xl border border-white/15 bg-black/50 px-4 text-sm text-white uppercase placeholder:normal-case placeholder:text-white/35 focus:border-[#FF123E] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[48px] shrink-0 rounded-xl bg-white px-5 text-sm font-extrabold text-black transition hover:bg-white/90"
                    >
                      Применить
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* 2. ВКЛАДКА ПОДКЛЮЧЕНИЕ */}
          {activeTab === 'connect' && (
            <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                Подключение устройств
              </h1>
              <p className="mt-2 text-sm text-white/70">
                Выберите удобный клиент или скопируйте ключ подписки для импорта на
                телефоне, ПК или Smart TV.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleClientDeepLink('Happ')}
                  className="liquid-glass-crimson flex min-h-[56px] items-center justify-between rounded-2xl px-6 text-base font-extrabold text-white transition hover:-translate-y-0.5"
                >
                  <span>Подключить в Happ</span>
                  <ArrowUpRight className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleClientDeepLink('INCY')}
                  className="liquid-glass flex min-h-[56px] items-center justify-between rounded-2xl px-6 text-base font-extrabold text-white transition hover:-translate-y-0.5 hover:border-white/30"
                >
                  <span>Подключить в INCY</span>
                  <ArrowUpRight className="h-5 w-5" />
                </button>
              </div>

              {/* Поле с ключом подписки */}
              <div className="mt-6 rounded-2xl border border-white/12 bg-black/45 p-4 sm:p-5">
                <div className="text-xs font-semibold text-white/60">
                  Ваш персональный ключ подписки
                </div>
                <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <code className="tabular-nums flex-1 truncate rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-white/90 sm:text-sm">
                    {account.subscription.subscriptionKey}
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        account.subscription.subscriptionKey,
                        'Ключ подписки скопирован'
                      )
                    }
                    className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-extrabold text-black transition hover:bg-white/90"
                  >
                    <Copy className="h-4 w-4" />
                    <span>Копировать</span>
                  </button>
                </div>
              </div>

              {/* Кнопки QR-код и Скачать приложение */}
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setQrOpen(true)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 text-sm font-bold text-white transition hover:border-white/30 hover:bg-white/10"
                >
                  <QrCode className="h-4 w-4 text-[#FF4D72]" />
                  <span>QR-код</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDownloadOpen((v) => !v)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 text-sm font-bold text-white transition hover:border-white/30 hover:bg-white/10"
                >
                  <Download className="h-4 w-4 text-[#FF4D72]" />
                  <span>Скачать приложение</span>
                </button>
              </div>

              {downloadOpen && (
                <div className="mt-5 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      platform: 'iPhone / iPad',
                      client: 'Happ · App Store',
                      href: 'https://apps.apple.com/app/happ-proxy-utility/id6504287215',
                    },
                    {
                      platform: 'Android',
                      client: 'Happ · Google Play',
                      href: 'https://play.google.com/store/apps/details?id=com.happproxy',
                    },
                    {
                      platform: 'Windows / macOS',
                      client: 'Hiddify / Happ Desktop',
                      href: ALPAN_CONFIG.botUrl,
                    },
                    {
                      platform: 'Smart TV / Android TV',
                      client: 'Happ TV · APK в боте',
                      href: ALPAN_CONFIG.botUrl,
                    },
                  ].map((item) => (
                    <a
                      key={item.platform}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.04] p-4 transition hover:border-[#FF123E]/60"
                    >
                      <span className="font-display text-sm font-extrabold text-white">
                        {item.platform}
                      </span>
                      <span className="mt-1 flex items-center justify-between text-xs text-white/60">
                        <span>{item.client}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. ВКЛАДКА УСТРОЙСТВА */}
          {activeTab === 'devices' && (
            <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                    Устройства ({account.devices.length} из{' '}
                    {account.subscription.deviceLimit})
                  </h1>
                  <p className="mt-1 text-sm text-white/70">
                    Управляйте активными подключениями. Отвяжите старый гаджет, чтобы
                    освободить слот.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="liquid-glass-crimson inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-2xl px-6 text-sm font-extrabold text-white transition"
                >
                  <Plus className="h-4 w-4" />
                  <span>Добавить слот за 67 ₽/мес</span>
                </button>
              </div>

              <div className="mt-6 space-y-3">
                {account.devices.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
                    <p className="font-display text-base font-bold text-white">
                      Активных устройств пока нет
                    </p>
                    <p className="mt-1 text-sm text-white/60">
                      Откройте раздел «Подключение», чтобы привязать телефон, ПК или TV.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('connect')}
                      className="liquid-glass-crimson mt-4 min-h-[44px] rounded-xl px-5 text-sm font-bold text-white"
                    >
                      Перейти к подключению
                    </button>
                  </div>
                ) : (
                  account.devices.map((dev) => (
                    <div
                      key={dev.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-white/12 bg-white/[0.04] p-4 sm:flex-row sm:items-center sm:px-5"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#FF123E]/15 text-[#FF4D72]">
                          {dev.platform === 'Smart TV' ? (
                            <Tv className="h-5 w-5" />
                          ) : dev.platform === 'iOS' || dev.platform === 'Android' ? (
                            <Smartphone className="h-5 w-5" />
                          ) : (
                            <Laptop className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <div className="font-display text-base font-extrabold text-white">
                            {dev.name}
                          </div>
                          <div className="mt-0.5 text-xs text-white/60">
                            {dev.client} · {dev.location} · Активность: {dev.lastActive}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUnlinkDevice(dev.id)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-4 text-xs font-bold text-red-200 transition hover:bg-red-500/20"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>Отвязать</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 4. ВКЛАДКА ПРОДЛИТЬ ПОДПИСКУ */}
          {activeTab === 'renew' && (
            <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                Продлить подписку
              </h1>
              <p className="mt-1 text-sm text-white/70">
                Дни прибавляются к текущему сроку ({expiresFormatted}) — ничего не сгорает.
              </p>

              {/* Выбор количества устройств */}
              <div className="mt-6">
                <div className="mb-2 text-xs font-semibold text-white/70">
                  Количество устройств (сейчас в аккаунте:{' '}
                  {account.subscription.deviceLimit}):
                </div>
                <div className="flex flex-wrap gap-2">
                  {[3, 4, 5, 6, 7, 8, 9, 10].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setRenewDevices(cnt)}
                      className={`tabular-nums min-h-[42px] min-w-[42px] rounded-xl px-3 text-sm font-bold transition ${
                        renewDevices === cnt
                          ? 'liquid-glass-crimson text-white'
                          : 'border border-white/12 bg-white/[0.04] text-white/70 hover:text-white'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Выбор тарифа 1 / 3 / 6 / 12 мес */}
              <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {PRICING_TIERS.map((tier) => {
                  const active = tier.id === selectedPlanId;
                  const calc = calculateTierPricing(tier, renewDevices);
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSelectedPlanId(tier.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-[#FF123E] bg-[#FF123E]/18 shadow-[0_0_28px_rgba(255,18,62,0.28)]'
                          : 'border-white/12 bg-white/[0.03] hover:border-white/25'
                      }`}
                    >
                      <div>
                        <div className="font-display text-base font-extrabold text-white">
                          {tier.title}
                        </div>
                        {tier.badge && (
                          <div className="mt-1 text-xs font-semibold text-[#FF6B8B]">
                            {tier.badge}
                          </div>
                        )}
                      </div>
                      <div className="mt-4">
                        <div className="tabular-nums text-2xl font-extrabold text-white">
                          {calc.totalPrice.toLocaleString('ru-RU')} ₽
                        </div>
                        <div className="text-xs text-white/55">
                          {calc.effectiveMonthly.toLocaleString('ru-RU')} ₽/мес
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Выбор способа оплаты */}
              <div className="mt-6">
                <div className="mb-2 text-xs font-semibold text-white/70">
                  Способ оплаты
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`min-h-[46px] rounded-xl border px-3 text-sm font-bold transition ${
                          active
                            ? 'border-white bg-white text-black'
                            : 'border-white/12 bg-white/[0.04] text-white/75 hover:border-white/30'
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Итого и кнопка Оплатить */}
              <div className="mt-7 flex flex-col justify-between gap-4 rounded-2xl border border-white/15 bg-black/50 p-5 sm:flex-row sm:items-center">
                <div>
                  <div className="text-xs text-white/60">
                    Новая дата окончания подписки:
                  </div>
                  <div className="font-display mt-1 text-lg font-extrabold text-emerald-300">
                    {projectedExpiryDate} (+{renewCalc.totalMonths * 30} дн.)
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handlePayRenew}
                  className="liquid-glass-crimson min-h-[52px] rounded-full px-8 py-3.5 text-base font-extrabold text-white transition hover:-translate-y-0.5"
                >
                  Оплатить {renewCalc.totalPrice.toLocaleString('ru-RU')} ₽
                </button>
              </div>
            </div>
          )}

          {/* 5. ВКЛАДКА ИСТОРИЯ И ПЛАТЕЖИ */}
          {activeTab === 'history' && (
            <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                История подписки и платежей
              </h1>
              <p className="mt-1 text-sm text-white/70">
                Все оплаты, активации промокодов и начисления дней.
              </p>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/12 text-xs text-white/50">
                      <th className="py-3 pr-4 font-semibold">ДАТА</th>
                      <th className="py-3 pr-4 font-semibold">ОПЕРАЦИЯ</th>
                      <th className="py-3 pr-4 font-semibold">МЕТОД</th>
                      <th className="py-3 pr-4 font-semibold">СРОК</th>
                      <th className="py-3 text-right font-semibold">СУММА</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {account.history.map((item) => (
                      <tr key={item.id}>
                        <td className="tabular-nums py-3.5 pr-4 text-xs text-white/60">
                          {item.date}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-white">
                          {item.title}
                        </td>
                        <td className="py-3.5 pr-4 text-white/70">{item.method}</td>
                        <td className="tabular-nums py-3.5 pr-4 font-bold text-emerald-300">
                          {item.daysDelta}
                        </td>
                        <td className="tabular-nums py-3.5 text-right font-bold text-white">
                          {item.amountLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. ВКЛАДКА ПРИГЛАСИТЬ ДРУГА */}
          {activeTab === 'referral' && (
            <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                Пригласить друга — 30% с каждой оплаты
              </h1>
              <p className="mt-2 text-sm text-white/70 sm:text-base">
                Отправьте ссылку друзьям — вы будете получать 30% от всех их платежей на
                свой баланс ALPAN.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
                  <div className="text-xs text-white/55">Приглашено друзей</div>
                  <div className="tabular-nums mt-1 text-2xl font-extrabold text-white">
                    {account.referral.invitedCount}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
                  <div className="text-xs text-white/55">Заработано всего</div>
                  <div className="tabular-nums mt-1 text-2xl font-extrabold text-white">
                    {account.referral.earnedRub.toLocaleString('ru-RU')} ₽
                  </div>
                </div>
                <div className="rounded-2xl border border-[#FF123E]/40 bg-[#FF123E]/15 p-4">
                  <div className="text-xs text-[#FF8DA5]">Текущий баланс</div>
                  <div className="tabular-nums mt-1 text-2xl font-extrabold text-white">
                    {account.referral.balanceRub.toLocaleString('ru-RU')} ₽
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-white/12 bg-black/50 p-4 sm:p-5">
                <div className="text-xs font-semibold text-white/60">
                  Ваша ссылка-приглашение
                </div>
                <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <code className="tabular-nums flex-1 truncate rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-white/90 sm:text-sm">
                    {account.referral.link}
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        account.referral.link,
                        'Ссылка-приглашение скопирована'
                      )
                    }
                    className="liquid-glass-crimson inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-extrabold text-white"
                  >
                    <Copy className="h-4 w-4" />
                    <span>Скопировать ссылку-приглашение</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 7. ВКЛАДКА ПОДДЕРЖКА */}
          {activeTab === 'support' && (
            <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                Поддержка ALPAN
              </h1>
              <p className="mt-2 text-sm text-white/70 sm:text-base">
                Если возникли сложности с подключением на телефоне, ПК или Smart TV —
                наши специалисты помогут в Telegram за несколько минут.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <a
                  href={ALPAN_CONFIG.supportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass-crimson flex min-h-[60px] items-center justify-between rounded-2xl px-6 py-4 text-base font-extrabold text-white"
                >
                  <div className="flex items-center gap-3">
                    <MessageCircle className="h-5 w-5" />
                    <span>Написать в {ALPAN_CONFIG.supportHandle}</span>
                  </div>
                  <ArrowUpRight className="h-5 w-5" />
                </a>

                <a
                  href={ALPAN_CONFIG.botUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass flex min-h-[60px] items-center justify-between rounded-2xl px-6 py-4 text-base font-extrabold text-white hover:border-white/30"
                >
                  <div className="flex items-center gap-3">
                    <Bot className="h-5 w-5 text-[#FF4D72]" />
                    <span>Открыть бота {ALPAN_CONFIG.botHandle}</span>
                  </div>
                  <ArrowUpRight className="h-5 w-5" />
                </a>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Модальное окно QR-кода */}
      {qrOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setQrOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="liquid-glass w-full max-w-sm rounded-3xl p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-white">
                QR-код подписки
              </h3>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white"
                aria-label="Закрыть QR-код"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mx-auto mt-5 inline-flex rounded-2xl bg-white p-4">
              <QRCodeSVG
                value={account.subscription.subscriptionKey}
                size={210}
                level="M"
              />
            </div>

            <p className="mt-4 text-xs text-white/65">
              Отсканируйте код в приложении Happ или INCY на другом устройстве для
              мгновенного импорта подписки.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
