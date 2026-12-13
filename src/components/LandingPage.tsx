import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  ChevronDown,
  Copy,
  Gift,
  Globe,
  Menu,
  MessageCircle,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import {
  ALPAN_CONFIG,
  COMPARISON_ROWS,
  FAQ_ITEMS,
  MARQUEE_PLATFORMS,
  PRICING_TIERS,
  SERVER_NETWORK,
  calculateTierPricing,
  type PricingTier,
} from '../data/alpanData';
import { Phone3DViewer } from './Phone3DViewer';
import { Globe3DViewer } from './Globe3DViewer';
import { LegalModal } from './LegalModal';

interface LandingPageProps {
  isAuthenticated: boolean;
  referralLink: string;
  revealReady: boolean;
  onNavigate: (route: string) => void;
  onSelectPlan: (tier: PricingTier, deviceCount: number) => void;
}

/* Гарантированное появление плашек: срабатывает и при входе, и при быстрой прокрутке мимо элемента */
const ScrollRevealBeat: React.FC<{
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}> = ({ children, className = '', delayMs = 0 }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (shown) return;
    const el = ref.current;
    if (!el) return;

    const checkPosition = () => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 140) {
        setShown(true);
        return true;
      }
      return false;
    };

    if (checkPosition()) return;

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting || checkPosition()) {
          setShown(true);
          obs.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: '140px 0px' }
    );
    obs.observe(el);

    const onScroll = () => {
      if (checkPosition()) {
        window.removeEventListener('scroll', onScroll);
        obs.disconnect();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      obs.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [shown]);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: shown ? `${Math.min(delayMs, 80)}ms` : '0ms',
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`transition-all duration-700 ${
        shown
          ? 'translate-y-0 scale-100 opacity-100'
          : 'translate-y-5 scale-[0.99] opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
};

/* Чёткие векторные флаги стран (корректно отображаются на Windows, iOS и Android) */
const CountryFlagIcon: React.FC<{ countryId: string }> = ({ countryId }) => {
  switch (countryId) {
    case 'fi':
      return (
        <svg viewBox="0 0 28 20" className="h-5 w-7 shrink-0 rounded-[4px] shadow-sm" aria-hidden="true">
          <rect width="28" height="20" fill="#FFFFFF" />
          <rect x="8" width="5" height="20" fill="#003580" />
          <rect y="7.5" width="28" height="5" fill="#003580" />
        </svg>
      );
    case 'se':
      return (
        <svg viewBox="0 0 28 20" className="h-5 w-7 shrink-0 rounded-[4px] shadow-sm" aria-hidden="true">
          <rect width="28" height="20" fill="#006AA7" />
          <rect x="8" width="4.5" height="20" fill="#FECC00" />
          <rect y="7.8" width="28" height="4.4" fill="#FECC00" />
        </svg>
      );
    case 'pl':
      return (
        <svg viewBox="0 0 28 20" className="h-5 w-7 shrink-0 rounded-[4px] shadow-sm" aria-hidden="true">
          <rect width="28" height="10" fill="#FFFFFF" />
          <rect y="10" width="28" height="10" fill="#DC143C" />
        </svg>
      );
    case 'nl':
      return (
        <svg viewBox="0 0 28 20" className="h-5 w-7 shrink-0 rounded-[4px] shadow-sm" aria-hidden="true">
          <rect width="28" height="6.7" fill="#AE1C28" />
          <rect y="6.7" width="28" height="6.6" fill="#FFFFFF" />
          <rect y="13.3" width="28" height="6.7" fill="#21468B" />
        </svg>
      );
    case 'de':
      return (
        <svg viewBox="0 0 28 20" className="h-5 w-7 shrink-0 rounded-[4px] shadow-sm" aria-hidden="true">
          <rect width="28" height="6.7" fill="#111111" />
          <rect y="6.7" width="28" height="6.6" fill="#DD0000" />
          <rect y="13.3" width="28" height="6.7" fill="#FFCE00" />
        </svg>
      );
    case 'fr':
    default:
      return (
        <svg viewBox="0 0 28 20" className="h-5 w-7 shrink-0 rounded-[4px] shadow-sm" aria-hidden="true">
          <rect width="9.4" height="20" fill="#0055A4" />
          <rect x="9.3" width="9.4" height="20" fill="#FFFFFF" />
          <rect x="18.6" width="9.4" height="20" fill="#EF4135" />
        </svg>
      );
  }
};

/* Реальный векторный логотип OpenAI / ChatGPT */
const OpenAILogo: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5z" />
  </svg>
);

/* Реальный векторный логотип Google Gemini */
const GeminiLogo: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="geminiRealGrad" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#1BA1E3" />
        <stop offset="50%" stopColor="#6D7CFF" />
        <stop offset="100%" stopColor="#FF5C8D" />
      </linearGradient>
    </defs>
    <path
      fill="url(#geminiRealGrad)"
      d="M12 1C12.55 7.08 16.92 11.45 23 12C16.92 12.55 12.55 16.92 12 23C11.45 16.92 7.08 12.55 1 12C7.08 11.45 11.45 7.08 12 1Z"
    />
  </svg>
);

/* Реальный векторный логотип Anthropic Claude */
const ClaudeLogo: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M12.92 2.21l.98 6.84 4.86-4.96.86.87-4.08 5.54 6.53-1.45.28 1.2-6.48 1.66 6.21 2.75-.5 1.13-6.06-2.85 3.63 5.83-1.05.65-3.82-5.7-.92 6.84-1.22-.16.84-6.83-4.9 4.92-.86-.86 4.13-5.5-6.54 1.4-.28-1.2 6.49-1.6-6.18-2.81.5-1.12 6.03 2.91-3.58-5.86 1.05-.64 3.77 5.74.98-6.84z" />
  </svg>
);

const ROUTE_NODES = SERVER_NETWORK.slice(0, 6);

export const LandingPage: React.FC<LandingPageProps> = ({
  isAuthenticated,
  referralLink,
  revealReady,
  onNavigate,
  onSelectPlan,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);
  const [copiedToast, setCopiedToast] = useState(false);
  const [selectedCityId, setSelectedCityId] = useState<string>('se');

  const selectedRoute =
    ROUTE_NODES.find((node) => node.id === selectedCityId) ?? ROUTE_NODES[1];

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyReferral = () => {
    navigator.clipboard?.writeText(referralLink).catch(() => undefined);
    setCopiedToast(true);
    window.setTimeout(() => setCopiedToast(false), 2200);
  };

  return (
    <div className="relative z-10 min-h-screen w-full pb-10">
      {/* 1. Верхняя официальная плашка */}
      <div className="border-b border-[#FF123E]/30 bg-gradient-to-r from-[#1c0208]/95 via-[#3b0412]/95 to-[#1c0208]/95 px-3.5 py-1.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1140px] flex-wrap items-center justify-center gap-2.5 text-center sm:justify-between">
          <p className="text-[11px] font-medium text-white/85 sm:text-xs">
            Обход глушилок и белых списков. Новым —{' '}
            <span className="font-bold text-white">5 дней бесплатно</span> без карты.
          </p>
          <button
            type="button"
            onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login?trial=1')}
            className="smooth-cubic inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-full bg-white px-3 py-0.5 text-[11px] font-bold text-black shadow-sm transition duration-300 hover:scale-[1.03] active:scale-[0.98]"
          >
            <span>Забрать</span>
            <ArrowDownRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* 2. Шапка (Header) */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1140px] items-center justify-between gap-3 px-3.5 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex shrink-0 items-center gap-2 text-left"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/30 bg-gradient-to-br from-[#FF1644] to-[#8A001D] shadow-[0_4px_14px_rgba(255,18,62,0.45)]">
              <img
                src={ALPAN_CONFIG.logoPath}
                alt="ALPAN"
                className="h-4 w-4 object-contain brightness-0 invert"
              />
            </span>
            <span className="font-display text-sm font-bold tracking-tight text-white sm:text-base">
              Alpan VPN
            </span>
            <span className="inline-flex items-center text-[#FF2E58]" aria-label="Verified">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.41 14.59L6.7 12.7a.996.996 0 1 1 1.41-1.41L10.59 13.77l5.3-5.3a.996.996 0 1 1 1.41 1.41l-6.71 6.71z" />
              </svg>
            </span>
          </button>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Навигация">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="whitespace-nowrap text-xs font-medium text-white/75 transition hover:text-white xl:text-sm"
            >
              Возможности
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('network')}
              className="whitespace-nowrap text-xs font-medium text-white/75 transition hover:text-white xl:text-sm"
            >
              Сеть
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('locations')}
              className="whitespace-nowrap text-xs font-medium text-white/75 transition hover:text-white xl:text-sm"
            >
              Локации
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="whitespace-nowrap text-xs font-medium text-white/75 transition hover:text-white xl:text-sm"
            >
              Тарифы
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="whitespace-nowrap text-xs font-medium text-white/75 transition hover:text-white xl:text-sm"
            >
              Вопросы
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-1.5 text-xs font-medium text-emerald-300 xl:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="whitespace-nowrap">Сеть активна</span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
              className="liquid-glass smooth-cubic hidden min-h-[38px] whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold text-white transition duration-300 hover:-translate-y-0.5 sm:inline-flex sm:items-center sm:text-sm"
            >
              {isAuthenticated ? 'Личный кабинет' : 'Войти'}
            </button>

            <button
              type="button"
              onClick={() =>
                onNavigate(isAuthenticated ? '/dashboard?tab=connect' : '/login?trial=1')
              }
              className="liquid-glass-crimson smooth-cubic hidden min-h-[38px] whitespace-nowrap rounded-full px-5 py-1.5 text-xs font-bold text-white transition duration-300 hover:-translate-y-0.5 sm:inline-flex sm:items-center sm:gap-1.5 sm:text-sm"
            >
              <span>Подключить</span>
              <ArrowDownRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
              className="liquid-glass inline-flex min-h-[38px] items-center rounded-full px-3.5 text-xs font-semibold text-white sm:hidden"
            >
              {isAuthenticated ? 'Кабинет' : 'Войти'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="liquid-glass flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-white lg:hidden"
              aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
            >
              {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-black/95 px-3.5 py-3.5 backdrop-blur-2xl lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="liquid-glass min-h-[40px] rounded-xl px-3.5 text-left text-xs font-semibold text-white"
              >
                Возможности
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('network')}
                className="liquid-glass min-h-[40px] rounded-xl px-3.5 text-left text-xs font-semibold text-white"
              >
                Сеть
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('locations')}
                className="liquid-glass min-h-[40px] rounded-xl px-3.5 text-left text-xs font-semibold text-white"
              >
                Локации
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('pricing')}
                className="liquid-glass min-h-[40px] rounded-xl px-3.5 text-left text-xs font-semibold text-white"
              >
                Тарифы
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('faq')}
                className="liquid-glass col-span-2 min-h-[40px] rounded-xl px-3.5 text-left text-xs font-semibold text-white"
              >
                Вопросы и ответы
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(
                    isAuthenticated ? '/dashboard?tab=connect' : '/login?trial=1'
                  );
                }}
                className="liquid-glass-crimson min-h-[44px] w-full rounded-xl px-4 text-xs font-bold text-white"
              >
                Подключить 5 дней бесплатно
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-[1140px] space-y-8 px-3.5 pt-4 sm:space-y-12 sm:px-6 sm:pt-7">
        {/* 3. HERO — крупный заголовок и увеличенные кнопки без лишней пустоты */}
        <section className="showcase-frame relative overflow-visible rounded-[24px] px-4 py-5 sm:rounded-[26px] sm:px-8 sm:py-8 lg:px-10 lg:py-8">
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[26px]"
            aria-hidden="true"
          >
            <div className="orizon-curtain absolute inset-0 opacity-85" />
            <div
              className="absolute -top-24 right-8 h-80 w-80 rounded-full opacity-50 blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,18,62,0.42) 0%, transparent 74%)',
              }}
            />
          </div>

          <div className="relative z-10 grid grid-cols-12 items-center gap-y-4 lg:gap-4">
            <div className="pointer-events-none relative z-20 col-span-7 flex flex-col items-start pr-1.5 sm:pr-0 lg:col-span-7">
              <div className="pointer-events-auto inline-flex flex-wrap items-center gap-1 rounded-full border border-[#FF123E]/45 bg-[#FF123E]/18 px-2 py-0.5 text-[9.5px] font-semibold text-[#FF9BB1] sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs">
                <span>NEW</span>
                <span aria-hidden="true">•</span>
                <span>Обход глушилок и белых списков</span>
              </div>

              <h1 className="font-display mt-2.5 text-[27px] font-extrabold leading-[1.06] text-white drop-shadow-[0_6px_22px_rgba(0,0,0,0.92)] sm:mt-4 sm:text-[48px] lg:text-[58px]">
                Интернет без{' '}
                <span className="font-serif-italic block text-[1.12em] text-[#FF4D72] sm:inline">
                  границ.
                </span>
              </h1>

              <p className="mt-2 max-w-xl text-[11.5px] leading-[1.45] text-white/82 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:mt-4 sm:text-base lg:text-[16px]">
                YouTube без рекламы, ChatGPT, Gemini, Claude и звонки. Работает даже при
                глушилках и белых списках — подключение в 1 тап через Happ или{' '}
                <span className="font-semibold text-white">INCY</span>.
              </p>

              {/* Desktop CTA Dock — увеличенные кнопки */}
              <div className="pointer-events-auto mt-6 hidden w-full max-w-[560px] flex-col gap-3 lg:flex">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(isAuthenticated ? '/dashboard' : '/login?trial=1')
                  }
                  className="liquid-glass-crimson smooth-cubic group flex min-h-[70px] w-full items-center justify-between gap-4 rounded-[20px] px-6 py-3.5 text-left transition duration-300 hover:-translate-y-0.5"
                >
                  <div className="relative z-10 flex flex-col">
                    <span className="font-display text-lg font-extrabold text-white">
                      Попробовать 5 дней бесплатно
                    </span>
                    <span className="mt-0.5 text-xs text-white/85">
                      Без карты • Мгновенная активация на 3 устройства
                    </span>
                  </div>
                  <span className="smooth-cubic relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-[14px] bg-white px-4 py-2.5 text-sm font-bold text-black shadow-md transition duration-300 group-hover:scale-[1.03]">
                    <span>Забрать</span>
                    <ArrowDownRight className="h-4 w-4" />
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <a
                    href={ALPAN_CONFIG.botUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-glass smooth-cubic group flex min-h-[64px] items-center justify-between gap-3 rounded-[18px] px-5 py-3 transition duration-300 hover:-translate-y-0.5"
                  >
                    <div className="relative z-10 flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-gradient-to-br from-[#FF123E]/35 to-white/5 text-[#FF6B8B]">
                        <Bot className="h-4.5 w-4.5" />
                      </span>
                      <div>
                        <div className="font-display text-sm font-bold text-white">
                          Открыть бота
                        </div>
                        <div className="text-xs text-white/60">
                          {ALPAN_CONFIG.botHandle}
                        </div>
                      </div>
                    </div>
                    <span className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/75 transition group-hover:bg-white/20 group-hover:text-white">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </a>

                  <button
                    type="button"
                    onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                    className="liquid-glass smooth-cubic group flex min-h-[64px] items-center justify-between gap-3 rounded-[18px] px-5 py-3 text-left transition duration-300 hover:-translate-y-0.5"
                  >
                    <div className="relative z-10 flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-gradient-to-br from-[#FF123E]/30 to-white/5 text-[#FF6B8B]">
                        <Smartphone className="h-4.5 w-4.5" />
                      </span>
                      <div>
                        <div className="font-display text-sm font-bold text-white">
                          {isAuthenticated ? 'Личный кабинет' : 'Войти на сайте'}
                        </div>
                        <div className="text-xs text-white/60">
                          Ключ, QR и INCY
                        </div>
                      </div>
                    </div>
                    <span className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/75 transition group-hover:bg-white/20 group-hover:text-white">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-7 gap-y-2 border-t border-white/10 pt-3.5 text-xs">
                  <div>
                    <span className="tabular-nums font-display text-base font-bold text-white">
                      15+ серверов
                    </span>
                    <span className="ml-1.5 text-white/55">8 стран Европы</span>
                  </div>
                  <div>
                    <span className="tabular-nums font-display text-base font-bold text-[#FF6B8B]">
                      ∞ трафик
                    </span>
                    <span className="ml-1.5 text-white/55">без лимита</span>
                  </div>
                  <div>
                    <span className="tabular-nums font-display text-base font-bold text-white">
                      1 тап
                    </span>
                    <span className="ml-1.5 text-white/55">Happ / INCY</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: 3D iPhone immediately visible on right side */}
            <div className="relative z-10 col-span-5 -ml-3 -mr-2 sm:-ml-10 sm:-mr-4 lg:col-span-5 lg:-ml-14 lg:-mr-6">
              <Phone3DViewer
                variant="bot"
                entranceFrom="right"
                revealActive={revealReady}
                fallbackImage={ALPAN_CONFIG.botScreenshotPath}
                caption="Telegram-бот @AlpanVPNrobot на экране iPhone 17 Pro"
                className="!h-[260px] sm:!h-[490px] lg:!h-[600px]"
              />
            </div>

            {/* Mobile/Tablet CTA Dock — увеличенные удобные кнопки под палец */}
            <div className="relative z-20 col-span-12 flex flex-col gap-2.5 pt-0.5 lg:hidden">
              <button
                type="button"
                onClick={() =>
                  onNavigate(isAuthenticated ? '/dashboard' : '/login?trial=1')
                }
                className="liquid-glass-crimson group flex min-h-[58px] w-full items-center justify-between gap-2.5 rounded-[18px] px-3.5 py-2.5 text-left transition sm:min-h-[62px] sm:gap-3 sm:px-4 sm:py-3"
              >
                <div className="relative z-10 flex min-w-0 flex-col">
                  <span className="font-display text-[15px] font-bold leading-snug text-white sm:text-base">
                    Попробовать 5 дней бесплатно
                  </span>
                  <span className="mt-0.5 text-[11px] text-white/85">
                    Без карты • 3 устройства сразу
                  </span>
                </div>
                <span className="relative z-10 inline-flex shrink-0 items-center gap-1 rounded-[12px] bg-white px-3 py-2 text-xs font-bold text-black shadow-md sm:px-3.5">
                  <span>Забрать</span>
                  <ArrowDownRight className="h-3.5 w-3.5" />
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={ALPAN_CONFIG.botUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass flex min-h-[52px] items-center justify-between gap-2 rounded-[16px] px-3.5 py-2.5 sm:min-h-[56px] sm:px-4"
                >
                  <div className="relative z-10 min-w-0">
                    <div className="font-display truncate text-xs font-bold text-white sm:text-sm">
                      Открыть бота
                    </div>
                    <div className="truncate text-[10px] text-white/60 sm:text-xs">
                      {ALPAN_CONFIG.botHandle}
                    </div>
                  </div>
                  <ArrowUpRight className="relative z-10 h-4 w-4 shrink-0 text-white/80" />
                </a>

                <button
                  type="button"
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                  className="liquid-glass flex min-h-[52px] items-center justify-between gap-2 rounded-[16px] px-3.5 py-2.5 text-left sm:min-h-[56px] sm:px-4"
                >
                  <div className="relative z-10 min-w-0">
                    <div className="font-display truncate text-xs font-bold text-white sm:text-sm">
                      {isAuthenticated ? 'Кабинет' : 'Войти'}
                    </div>
                    <div className="truncate text-[10px] text-white/60 sm:text-xs">
                      Ключ и INCY
                    </div>
                  </div>
                  <ArrowRight className="relative z-10 h-4 w-4 shrink-0 text-[#FF6B8B]" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. MARQUEE */}
        <section
          aria-label="Поддерживаемые сервисы"
          className="liquid-glass overflow-hidden rounded-xl py-2.5"
        >
          <div className="animate-marquee relative z-10 flex items-center gap-2.5">
            {[...MARQUEE_PLATFORMS, ...MARQUEE_PLATFORMS].map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="flex shrink-0 items-center gap-2 rounded-lg border border-white/10 bg-black/45 px-3 py-1"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#FF123E]/25 text-[#FF5C7F]">
                  {idx % 6 === 0 && <Play className="h-3 w-3" />}
                  {idx % 6 === 1 && <Sparkles className="h-3 w-3" />}
                  {idx % 6 === 2 && <Globe className="h-3 w-3" />}
                  {idx % 6 === 3 && <MessageCircle className="h-3 w-3" />}
                  {idx % 6 === 4 && <Wifi className="h-3 w-3" />}
                  {idx % 6 === 5 && <Zap className="h-3 w-3" />}
                </span>
                <span className="whitespace-nowrap text-xs font-medium text-white sm:text-sm">
                  {item.label}
                </span>
                <span className="whitespace-nowrap text-[11px] text-white/50">
                  {item.tag}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 5. ПОЭТАПНАЯ ЛЕНТА ПРЕИМУЩЕСТВ */}
        <section id="features" className="scroll-mt-20 space-y-3.5">
          <div className="max-w-2xl pb-1">
            <p className="text-[11px] font-bold tracking-[0.16em] text-[#FF4D72]">
              ПРЕИМУЩЕСТВА ALPAN
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              Не просто VPN.{' '}
              <span className="text-white/55">Создан под задачи </span>
              <span className="font-serif-italic text-[1.1em] text-[#FF4D72]">
                каждого дня.
              </span>
            </h2>
          </div>

          {/* 1) YouTube без рекламы */}
          <ScrollRevealBeat>
            <div className="liquid-glass overflow-hidden rounded-[22px] p-4 sm:p-6">
              <div className="relative z-10 grid items-center gap-4 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#FF123E]/40 bg-[#FF123E]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#FF8DA5]">
                    <span>01</span>
                    <span>•</span>
                    <span>YouTube & Smart TV</span>
                  </div>
                  <h3 className="font-display mt-2.5 text-xl font-bold text-white sm:text-2xl">
                    YouTube{' '}
                    <span className="font-serif-italic text-[1.08em] text-[#FF4D72]">
                      без рекламы
                    </span>
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/78 sm:text-sm">
                    Вся реклама и прероллы вырезаются на сервере до того, как ролик
                    откроется на экране. Смотрите в{' '}
                    <strong className="text-white">4K HDR</strong> на телефоне и
                    телевизоре даже при обходе глушилок и белых списков.
                  </p>
                </div>

                <div className="lg:col-span-6">
                  <div className="relative overflow-hidden rounded-[18px] border border-white/12 bg-black/55 p-3.5 sm:p-4">
                    <div className="animate-yt-sweep pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/12 to-transparent" />
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3">
                        <div className="animate-float-slow flex h-10 w-13 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF0033] to-[#C20024] shadow-[0_0_24px_rgba(255,0,51,0.5)]">
                          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden="true">
                            <path d="M8 5.5v13l11-6.5-11-6.5z" />
                          </svg>
                        </div>
                        <div>
                          <div className="font-display text-sm font-bold text-white">
                            YouTube 4K HDR
                          </div>
                          <div className="text-[11px] text-emerald-300">
                            Реклама вырезана · 0 пауз
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 sm:text-[11px]">
                        AdBlock Сервер
                      </span>
                    </div>

                    <div className="mt-3 space-y-1">
                      <div className="flex justify-between text-[11px] text-white/55">
                        <span>Поток без прероллов</span>
                        <span className="tabular-nums font-bold text-white">2160p60</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#FF0033] via-[#FF4D72] to-[#FF94A8]" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ScrollRevealBeat>

          {/* 2) Реальные логотипы нейросетей: ChatGPT, Gemini и Claude */}
          <ScrollRevealBeat delayMs={40}>
            <div className="liquid-glass overflow-hidden rounded-[22px] p-4 sm:p-6">
              <div className="relative z-10 grid items-center gap-4 lg:grid-cols-12">
                <div className="order-2 grid grid-cols-3 gap-2 sm:gap-2.5 lg:order-1 lg:col-span-6">
                  <div className="liquid-glass animate-float-slow flex flex-col items-center justify-center rounded-xl p-2.5 text-center sm:p-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-500/15 text-emerald-300 sm:h-10 sm:w-10">
                      <OpenAILogo className="h-5 w-5" />
                    </div>
                    <span className="font-display mt-1.5 text-[11px] font-bold text-white sm:text-xs">
                      ChatGPT
                    </span>
                    <span className="mt-0.5 text-[10px] text-emerald-300">Без банов</span>
                  </div>

                  <div
                    className="liquid-glass animate-float-slow flex flex-col items-center justify-center rounded-xl p-2.5 text-center sm:p-3"
                    style={{ animationDelay: '0.7s' }}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-400/30 bg-sky-500/15 sm:h-10 sm:w-10">
                      <GeminiLogo className="h-5 w-5" />
                    </div>
                    <span className="font-display mt-1.5 text-[11px] font-bold text-white sm:text-xs">
                      Gemini
                    </span>
                    <span className="mt-0.5 text-[10px] text-sky-300">Чистый IP</span>
                  </div>

                  <div
                    className="liquid-glass animate-float-slow flex flex-col items-center justify-center rounded-xl p-2.5 text-center sm:p-3"
                    style={{ animationDelay: '1.4s' }}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/15 text-[#EB7E54] sm:h-10 sm:w-10">
                      <ClaudeLogo className="h-5 w-5" />
                    </div>
                    <span className="font-display mt-1.5 text-[11px] font-bold text-white sm:text-xs">
                      Claude
                    </span>
                    <span className="mt-0.5 text-[10px] text-amber-300">0 капчи</span>
                  </div>
                </div>

                <div className="order-1 lg:order-2 lg:col-span-6">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <span>02</span>
                    <span>•</span>
                    <span>Нейросети</span>
                  </div>
                  <h3 className="font-display mt-2.5 text-xl font-bold text-white sm:text-2xl">
                    ChatGPT, Gemini и Claude{' '}
                    <span className="font-serif-italic text-[1.08em] text-[#FF4D72]">
                      без банов
                    </span>
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/78 sm:text-sm">
                    Чистые европейские IP-адреса со встроенным обходом белых списков и
                    глушилок. Нейросети работают стабильно, без ошибок региона, лишней
                    капчи и блокировок аккаунтов.
                  </p>
                </div>
              </div>
            </div>
          </ScrollRevealBeat>

          {/* 3) Две парные плашки рядом */}
          <ScrollRevealBeat delayMs={40}>
            <div className="grid gap-3.5 lg:grid-cols-2">
              <div className="liquid-glass rounded-[22px] p-4 sm:p-5">
                <div className="relative z-10 flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF123E]/40 bg-[#FF123E]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#FF8DA5]">
                        <Zap className="h-3 w-3" />
                        <span>Подключение за 3 сек</span>
                      </span>
                      <span className="text-xs font-bold text-white/45">03</span>
                    </div>
                    <h3 className="font-display mt-2.5 text-lg font-bold text-white sm:text-xl">
                      Моментальное подключение в 1 тап
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/75 sm:text-sm">
                      Импорт в Happ или <strong className="text-white">INCY</strong> в одно
                      касание на iPhone, Android, ПК и Smart TV — с обходом белых списков
                      и без отключения VPN для российских сервисов.
                    </p>
                  </div>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <span className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-white">
                      Happ App
                    </span>
                    <span className="rounded-lg border border-[#FF123E]/40 bg-[#FF123E]/15 px-2.5 py-1 text-[11px] font-semibold text-[#FF9BB1]">
                      INCY v2.7+
                    </span>
                  </div>
                </div>
              </div>

              <div className="liquid-glass rounded-[22px] p-4 sm:p-5">
                <div className="relative z-10 flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <Wifi className="h-3 w-3" />
                        <span>Автопинг</span>
                      </span>
                      <span className="text-xs font-bold text-white/45">04</span>
                    </div>
                    <h3 className="font-display mt-2.5 text-lg font-bold text-white sm:text-xl">
                      Автоматический выбор лучшего сервера
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/75 sm:text-sm">
                      Клиент сам измеряет задержку до узлов и держит самый быстрый канал
                      без разрывов звонков и стримов.
                    </p>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between rounded-xl border border-white/12 bg-black/45 px-3.5 py-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      <span>Авто · Лучший сервер</span>
                    </div>
                    <span className="tabular-nums text-xs font-bold text-emerald-300">
                      36 ms
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </ScrollRevealBeat>

          {/* 4) Поддержка снизу */}
          <ScrollRevealBeat delayMs={50}>
            <div className="liquid-glass flex flex-col items-start justify-between gap-3.5 rounded-[22px] p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="relative z-10 flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-gradient-to-br from-[#FF123E]/40 to-[#99001E]/30 text-white">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-white sm:text-lg">
                      Живая поддержка в Telegram отвечает за 5 минут
                    </h3>
                    <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      Ежедневно
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-white/72 sm:text-sm">
                    Поможем подключить телефон, ноутбук, роутер или Smart TV в{' '}
                    <strong className="text-white">{ALPAN_CONFIG.supportHandle}</strong>.
                  </p>
                </div>
              </div>

              <a
                href={ALPAN_CONFIG.supportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass-crimson smooth-cubic relative z-10 inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-white transition duration-300 hover:-translate-y-0.5 sm:w-auto sm:text-sm"
              >
                <span>Написать в поддержку</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </ScrollRevealBeat>
        </section>

        {/* 6. БЛОК «СЕТЬ ALPAN» — 3D-айфон СЛЕВА с overflow-visible */}
        <section
          id="network"
          className="showcase-frame relative scroll-mt-20 overflow-visible rounded-[24px] px-4 py-5 sm:rounded-[26px] sm:px-8 sm:py-8 lg:px-10"
        >
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[26px]"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 900 320"
              className="absolute right-0 bottom-0 h-56 w-full opacity-40"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="orizonPulseFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(255, 18, 62, 0.36)" />
                  <stop offset="100%" stopColor="rgba(255, 18, 62, 0)" />
                </linearGradient>
              </defs>
              <path
                d="M 0 280 L 140 245 L 250 265 L 390 175 L 510 215 L 650 110 L 760 150 L 900 55 L 900 320 L 0 320 Z"
                fill="url(#orizonPulseFill)"
              />
              <path
                d="M 0 280 L 140 245 L 250 265 L 390 175 L 510 215 L 650 110 L 760 150 L 900 55"
                fill="none"
                stroke="#FF123E"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div className="relative z-10 grid items-center gap-4 lg:grid-cols-12">
            <div className="relative z-10 lg:order-1 lg:col-span-5 lg:-ml-8 lg:-mr-10">
              <Phone3DViewer
                variant="servers"
                entranceFrom="left"
                revealActive={true}
                fallbackImage={ALPAN_CONFIG.serversScreenshotPath}
                caption="Открытые серверы ALPAN на экране iPhone 17 Pro"
                className="!h-[295px] sm:!h-[480px] lg:!h-[580px]"
              />
            </div>

            <div className="relative z-20 lg:order-2 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FF123E]/45 bg-[#FF123E]/16 px-3 py-1 text-[11px] font-semibold text-[#FF8DA5]">
                <span>СЕТЬ ALPAN</span>
                <span aria-hidden="true">•</span>
                <span>Обходы глушилок и белых списков</span>
              </div>

              <h2 className="font-display mt-3 text-2xl font-extrabold leading-tight text-white drop-shadow-[0_6px_22px_rgba(0,0,0,0.9)] sm:text-4xl">
                15+ серверов.{' '}
                <span className="text-white/55">8 стран </span>
                <span className="font-serif-italic text-[1.1em] text-[#FF4D72]">
                  Европы.
                </span>
              </h2>

              <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-white/80 sm:text-base">
                Высокоскоростные узлы до 10 Гбит/с на базе{' '}
                <strong className="text-white">VLESS · REALITY</strong> со встроенным
                обходом белых списков и глушилок. Все серверы и их реальный пинг видны
                прямо в приложении.
              </p>

              <div className="mt-4 grid grid-cols-3 gap-1.5 sm:mt-5 sm:gap-2.5">
                <div className="liquid-glass rounded-xl p-2.5 sm:p-3.5">
                  <div className="tabular-nums font-display text-sm font-extrabold text-emerald-300 sm:text-xl">
                    от 36 ms
                  </div>
                  <div className="mt-0.5 text-[10px] text-white/60 sm:text-[11px]">
                    Пинг до Европы
                  </div>
                </div>
                <div className="liquid-glass rounded-xl p-2.5 sm:p-3.5">
                  <div className="tabular-nums font-display text-sm font-extrabold text-white sm:text-xl">
                    10 Гбит/с
                  </div>
                  <div className="mt-0.5 text-[10px] text-white/60 sm:text-[11px]">
                    Канал узлов
                  </div>
                </div>
                <div className="liquid-glass rounded-xl p-2.5 sm:p-3.5">
                  <div className="font-display text-sm font-extrabold text-[#FF6B8B] sm:text-xl">
                    Автопинг
                  </div>
                  <div className="mt-0.5 text-[10px] text-white/60 sm:text-[11px]">
                    Выбор узла
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-5">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(isAuthenticated ? '/dashboard?tab=connect' : '/login?trial=1')
                  }
                  className="liquid-glass-crimson smooth-cubic inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-full px-6 py-2.5 text-sm font-bold text-white transition duration-300 hover:-translate-y-0.5 sm:w-auto"
                >
                  <span>Подключиться в INCY и Happ</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-black">
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 7. ОТДЕЛЬНЫЙ БЛОК МАРШРУТИЗАЦИИ — СЛЕВА ЯРКИЙ 3D-ГЛОБУС, СПРАВА СПИСОК СЕРВЕРОВ С ФЛАГАМИ */}
        <section
          id="locations"
          className="showcase-frame relative scroll-mt-20 overflow-hidden rounded-[24px] px-4 py-5 sm:rounded-[26px] sm:px-8 sm:py-8"
        >
          <div className="relative z-10 mb-4 flex flex-col justify-between gap-2 sm:mb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] text-[#FF4D72]">
                ГЛОБАЛЬНАЯ МАРШРУТИЗАЦИЯ
              </p>
              <h2 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                Точки выхода{' '}
                <span className="font-serif-italic text-[#FF4D72]">на планете</span>
              </h2>
            </div>
            <p className="text-xs text-white/60">
              Покрутите 3D-глобус слева или выберите сервер с флагом справа
            </p>
          </div>

          <div className="relative z-10 grid items-center gap-5 lg:grid-cols-12">
            {/* СЛЕВА: яркий 3D-глобус Земли из светящихся точек */}
            <div className="lg:col-span-6">
              <Globe3DViewer
                selectedCityId={selectedCityId}
                onSelectCity={setSelectedCityId}
              />
            </div>

            {/* СПРАВА: список серверов с чёткими флагами */}
            <div className="space-y-3 lg:col-span-6">
              <div className="liquid-glass rounded-[16px] p-3.5 sm:p-4">
                <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider text-white/55 sm:text-[11px]">
                  <span>АКТИВНЫЙ МАРШРУТ</span>
                  <span className="text-emerald-300">{selectedRoute.protocol}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2.5 font-display text-sm font-bold text-white sm:text-base">
                  <span className="text-white/75">Вы</span>
                  <span className="h-px w-6 bg-gradient-to-r from-white/40 to-[#FF123E] sm:w-8" />
                  <span className="inline-flex items-center gap-2">
                    <CountryFlagIcon countryId={selectedRoute.id} />
                    <span>{selectedRoute.country}</span>
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-white/60 sm:text-xs">
                  {selectedRoute.city} · Задержка ~{selectedRoute.pingMs} ms
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-1 sm:gap-2">
                {ROUTE_NODES.map((node) => {
                  const active = node.id === selectedRoute.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setSelectedCityId(node.id)}
                      className={`flex w-full items-center justify-between gap-1.5 rounded-[14px] border px-2.5 py-2 text-left transition sm:gap-2 sm:px-3.5 sm:py-2.5 ${
                        active
                          ? 'border-[#FF123E]/70 bg-[#FF123E]/18 shadow-[0_0_20px_rgba(255,18,62,0.22)]'
                          : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                        <CountryFlagIcon countryId={node.id} />
                        <div className="min-w-0">
                          <div className="truncate font-display text-xs font-bold text-white sm:text-sm">
                            {node.country}
                          </div>
                          <div className="truncate text-[10px] text-white/55 sm:text-[11px]">
                            {node.city.split('·')[0].trim()}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`tabular-nums shrink-0 text-[10.5px] font-bold sm:text-xs ${
                          active ? 'text-[#FF8DA5]' : 'text-emerald-300'
                        }`}
                      >
                        {node.pingMs} ms
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 8. СРАВНИТЕЛЬНАЯ ТАБЛИЦА (на телефонах также удобные компактные карточки) */}
        <section className="space-y-3.5">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold tracking-[0.16em] text-[#FF4D72]">
              СРАВНЕНИЕ
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              ALPAN{' '}
              <span className="font-serif-italic text-white/65">или бесплатный VPN</span>
            </h2>
          </div>

          {/* Мобильный компактный вид */}
          <div className="space-y-2 md:hidden">
            {COMPARISON_ROWS.map((row) => (
              <div key={row.criterion} className="liquid-glass rounded-[16px] p-3.5">
                <div className="font-display text-xs font-bold text-white">
                  {row.criterion}
                </div>
                <div className="mt-1.5 flex items-start gap-2 text-xs text-emerald-300">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span className="text-white/90">{row.alpan}</span>
                </div>
                <div className="mt-1 text-[11px] text-white/45">
                  Бесплатный VPN: {row.freeVpn}
                </div>
              </div>
            ))}
          </div>

          {/* Десктопная таблица */}
          <div className="liquid-glass hidden overflow-hidden rounded-[22px] md:block">
            <div className="relative z-10 overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.03]">
                    <th className="px-5 py-3 text-[11px] font-semibold tracking-wider text-white/55">
                      КРИТЕРИЙ
                    </th>
                    <th className="px-5 py-3 text-sm font-bold text-[#FF4D72]">
                      ALPAN VPN
                    </th>
                    <th className="px-5 py-3 text-sm font-semibold text-white/55">
                      Бесплатный VPN
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-sm">
                  {COMPARISON_ROWS.map((row) => (
                    <tr
                      key={row.criterion}
                      className="transition hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-3 font-semibold text-white">
                        {row.criterion}
                      </td>
                      <td className="px-5 py-3 text-white/90">
                        <span className="inline-flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          <span>{row.alpan}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3 text-white/50">{row.freeVpn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 9. ТАРИФЫ «Месяцы в подарок» */}
        <section id="pricing" className="scroll-mt-20 space-y-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] text-[#FF4D72]">
              ТАРИФЫ
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              Месяцы{' '}
              <span className="font-serif-italic text-[1.12em] text-[#FF4D72]">
                в подарок
              </span>
            </h2>
            <p className="mt-1 text-xs text-white/70 sm:text-sm">
              Чем длиннее период — тем больше бесплатных месяцев вы получаете. 3
              устройства уже включены.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 sm:gap-3.5 xl:grid-cols-4">
            {PRICING_TIERS.map((tier) => {
              const calc = calculateTierPricing(tier, 3);
              return (
                <article
                  key={tier.id}
                  className={`smooth-cubic flex flex-col justify-between rounded-[22px] p-4 transition duration-400 hover:-translate-y-1 sm:p-5 ${
                    tier.highlight ? 'liquid-glass-crimson' : 'liquid-glass'
                  }`}
                >
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-white sm:text-base">
                        {tier.paidMonths}{' '}
                        {tier.paidMonths === 1
                          ? 'месяц'
                          : tier.paidMonths < 5
                            ? 'месяца'
                            : 'месяцев'}
                      </span>
                      {tier.bonusMonths > 0 ? (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            tier.highlight
                              ? 'bg-white text-black'
                              : 'border border-[#FF123E]/40 bg-[#FF123E]/18 text-[#FF9BB1]'
                          }`}
                        >
                          +{tier.bonusMonths} мес в подарок
                        </span>
                      ) : (
                        <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-white/65">
                          Старт
                        </span>
                      )}
                    </div>

                    <div className="mt-3.5 flex items-baseline gap-2 sm:mt-4">
                      <span className="tabular-nums font-display text-3xl font-extrabold text-white">
                        {calc.totalPrice.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-white/75">
                      Итого{' '}
                      <strong className="text-white">{calc.totalMonths} мес.</strong>{' '}
                      доступа ({calc.effectiveMonthly.toLocaleString('ru-RU')} ₽/мес)
                    </div>

                    <ul className="mt-3.5 space-y-1.5 border-t border-white/12 pt-3 text-xs text-white/85">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                        <span>3 устройства одновременно</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                        <span>Безлимит · YouTube без рекламы</span>
                      </li>
                      {calc.savings > 0 ? (
                        <li className="flex items-center gap-2 text-amber-200">
                          <Gift className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Экономия {calc.savings.toLocaleString('ru-RU')} ₽ (-
                            {calc.discountPercent}%)
                          </span>
                        </li>
                      ) : (
                        <li className="flex items-center gap-2 text-white/70">
                          <Check className="h-3.5 w-3.5 shrink-0 text-white/55" />
                          <span>Полный доступ ко всем серверам</span>
                        </li>
                      )}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectPlan(tier, 3)}
                    className={`smooth-cubic relative z-10 mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition duration-300 sm:text-sm ${
                      tier.highlight
                        ? 'bg-white text-black shadow-lg hover:scale-[1.02]'
                        : 'border border-white/20 bg-white/10 text-white hover:bg-white hover:text-black'
                    }`}
                  >
                    <span>{tier.ctaLabel}</span>
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  </button>
                </article>
              );
            })}
          </div>

          <p className="text-center text-xs font-medium text-white/55">
            СБП • Карта • Telegram Stars • Крипта. При продлении дни суммируются, а
            дополнительные устройства можно подключить в личном кабинете.
          </p>
        </section>

        {/* 10. ДВА ПРОМО-БЛОКА */}
        <section className="grid gap-3.5 lg:grid-cols-2">
          <div className="liquid-glass flex flex-col justify-between rounded-[22px] p-4 sm:p-6">
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#FF5C7F]">
                <Smartphone className="h-3.5 w-3.5" />
                <span>ЕДИНАЯ СИНХРОНИЗАЦИЯ</span>
              </div>
              <h3 className="font-display mt-2 text-lg font-bold text-white sm:text-xl">
                Одна подписка — везде
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/75 sm:text-sm">
                Бот <strong className="text-white">{ALPAN_CONFIG.botHandle}</strong>,
                Mini App и браузер работают с одним аккаунтом. Все дни и устройства
                синхронизируются мгновенно.
              </p>
            </div>
            <div className="relative z-10 mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                className="liquid-glass-crimson smooth-cubic min-h-[42px] rounded-full px-5 py-1.5 text-xs font-bold text-white transition duration-300 hover:-translate-y-0.5 sm:text-sm"
              >
                {isAuthenticated ? 'Открыть кабинет' : 'Войти в аккаунт'}
              </button>
              <a
                href={ALPAN_CONFIG.botUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-4 py-1.5 text-xs font-semibold text-white transition hover:border-white/30 sm:text-sm"
              >
                <span>Открыть бота</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="liquid-glass flex flex-col justify-between rounded-[22px] p-4 sm:p-6">
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#FF5C7F]">
                <Users className="h-3.5 w-3.5" />
                <span>ПАРТНЁРКА</span>
              </div>
              <h3 className="font-display mt-2 text-lg font-bold text-white sm:text-xl">
                Зови друзей — получай 30%
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/75 sm:text-sm">
                Делитесь персональной ссылкой и получайте 30% с каждой оплаты друзей
                на баланс подписки.
              </p>
            </div>
            <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyReferral}
                className="smooth-cubic inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-5 py-1.5 text-xs font-bold text-black transition duration-300 hover:scale-[1.02] sm:text-sm"
              >
                {copiedToast ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Ссылка скопирована!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Получить ссылку</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate(isAuthenticated ? '/dashboard?tab=referral' : '/login')
                }
                className="min-h-[42px] rounded-full border border-white/15 bg-black/45 px-4 py-1.5 text-xs font-semibold text-white transition hover:border-white/30 sm:text-sm"
              >
                Кабинет партнёра
              </button>
            </div>
          </div>
        </section>

        {/* 11. ФИНАЛЬНЫЙ CTA */}
        <section className="showcase-frame relative overflow-hidden rounded-[24px] px-5 py-7 text-center sm:rounded-[26px] sm:px-9 sm:py-9">
          <div
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              background:
                'radial-gradient(ellipse 65% 65% at 50% 0%, rgba(255,18,62,0.4) 0%, transparent 75%)',
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 mx-auto max-w-xl">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-semibold text-white/90">
              <Gift className="h-3.5 w-3.5 text-[#FF5C7F]" />
              <span>5 дней бесплатно · без карты</span>
            </div>
            <h2 className="font-display mt-3 text-2xl font-extrabold text-white sm:text-4xl">
              Свободный интернет{' '}
              <span className="font-serif-italic text-[1.1em] text-[#FF4D72]">
                за 2 минуты
              </span>
            </h2>
            <p className="mt-2.5 text-xs text-white/75 sm:text-sm">
              5 дней бесплатно. Без карты. Не понравится — просто не продлевай.
            </p>
            <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() =>
                  onNavigate(isAuthenticated ? '/dashboard' : '/login?trial=1')
                }
                className="liquid-glass-crimson smooth-cubic inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full px-6 py-2.5 text-sm font-bold text-white transition duration-300 hover:-translate-y-0.5"
              >
                <span>Забрать 5 дней бесплатно</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-black">
                  <ArrowDownRight className="h-3.5 w-3.5" />
                </span>
              </button>
              <a
                href={ALPAN_CONFIG.botUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass smooth-cubic inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5"
              >
                <span>Перейти в {ALPAN_CONFIG.botHandle}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </section>

        {/* 12. ЧАСТЫЕ ВОПРОСЫ (FAQ) */}
        <section id="faq" className="scroll-mt-20 space-y-3.5">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold tracking-[0.16em] text-[#FF4D72]">
              ВОПРОСЫ
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              Частые{' '}
              <span className="font-serif-italic text-[#FF4D72]">вопросы</span>
            </h2>
          </div>

          <div className="space-y-2">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.question}
                  className="liquid-glass overflow-hidden rounded-[16px] transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="relative z-10 flex min-h-[50px] w-full items-center justify-between gap-4 px-4 py-3 text-left sm:px-5"
                    aria-expanded={isOpen}
                  >
                    <span className="font-display text-sm font-semibold text-white sm:text-base">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-white/60 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-[#FF4D72]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="relative z-10 border-t border-white/10 px-4 py-3 text-xs leading-relaxed text-white/75 sm:px-5 sm:text-sm">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 13. Крупный полупрозрачный водяной знак ALPAN VPN перед футером */}
        <div
          className="pointer-events-none select-none overflow-hidden pt-4 text-center"
          aria-hidden="true"
        >
          <div className="font-display text-[clamp(3rem,14vw,9.8rem)] font-extrabold leading-[0.86] tracking-[-0.04em] text-white/[0.045]">
            ALPAN VPN
          </div>
        </div>

        <footer className="border-t border-white/10 pt-5 text-xs text-white/60 sm:text-sm">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/25 bg-gradient-to-br from-[#FF1644] to-[#8A001D]">
                <img
                  src={ALPAN_CONFIG.logoPath}
                  alt="ALPAN"
                  className="h-3.5 w-3.5 object-contain brightness-0 invert"
                />
              </span>
              <span className="font-display font-bold text-white">ALPAN © 2026</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <a
                href={ALPAN_CONFIG.botUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-white"
              >
                Бот
              </a>
              <a
                href={ALPAN_CONFIG.channelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-white"
              >
                Канал
              </a>
              <a
                href={ALPAN_CONFIG.supportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-white"
              >
                Поддержка
              </a>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="transition hover:text-white"
              >
                Соглашение
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="transition hover:text-white"
              >
                Конфиденциальность
              </button>
            </div>
          </div>
        </footer>
      </main>

      <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />
    </div>
  );
};
