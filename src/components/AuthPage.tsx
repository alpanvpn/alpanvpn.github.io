import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Check,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ALPAN_CONFIG } from '../data/alpanData';
import { accountService, type AlpanAccountState } from '../services/accountService';

interface AuthPageProps {
  isTrialIntent: boolean;
  onBack: () => void;
  onSuccess: (nextState: AlpanAccountState) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  isTrialIntent,
  onBack,
  onSuccess,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleGoogleLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      const fbUser = await accountService.signInWithGoogle();
      const account = await accountService.loadOrCreateAccount(fbUser, isTrialIntent);
      onSuccess(account);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось выполнить вход';
      if (msg.includes('popup-closed-by-user')) {
        setError('Окно авторизации было закрыто до завершения входа.');
      } else {
        setError('Не удалось войти через Google. Проверьте настройки браузера и попробуйте снова.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative z-10 min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-[980px]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-1.5 text-xs font-semibold text-white/80 transition hover:border-white/25 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>На главную</span>
        </button>

        <div className="mt-5 grid items-stretch gap-5 lg:grid-cols-12">
          {/* Левый информационный блок */}
          <div className="liquid-glass flex flex-col justify-between rounded-[24px] p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-gradient-to-br from-[#FF1644] to-[#8A001D]">
                  <img
                    src={ALPAN_CONFIG.logoPath}
                    alt="ALPAN"
                    className="h-4.5 w-4.5 object-contain brightness-0 invert"
                  />
                </span>
                <span className="font-display text-lg font-bold text-white">
                  ALPAN ID
                </span>
              </div>

              <h1 className="font-display mt-5 text-2xl font-bold leading-tight text-white">
                Облачный личный кабинет ALPAN
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-white/75 sm:text-sm">
                Профиль, дни подписки, привязанные устройства, история платежей и
                промокоды сохраняются в облаке и синхронизируются между устройствами.
              </p>

              <div className="mt-5 space-y-2.5 border-t border-white/10 pt-5 text-xs text-white/85 sm:text-sm">
                <div className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>5 дней доступа бесплатно при первой регистрации</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Импорт ключей в Happ и INCY, QR-код и слоты</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Автоматическое продление срока при оплате</span>
                </div>
              </div>
            </div>

            {isTrialIntent && (
              <div className="mt-5 rounded-xl border border-[#FF123E]/40 bg-[#FF123E]/15 p-3.5 text-xs text-white/90">
                <div className="flex items-center gap-2 font-bold text-[#FF8DA5]">
                  <Sparkles className="h-4 w-4" />
                  <span>Подарок: +5 дней бесплатно</span>
                </div>
                <p className="mt-1 text-white/75">
                  После входа через Google бонусные дни сразу зачислятся на ваш аккаунт.
                </p>
              </div>
            )}
          </div>

          {/* Правый блок входа через Firebase Auth */}
          <div className="liquid-glass flex flex-col justify-between rounded-[24px] p-6 sm:p-8 lg:col-span-7">
            <div>
              <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                Вход в личный кабинет
              </h2>
              <p className="mt-1.5 text-xs text-white/65 sm:text-sm">
                Безопасная авторизация через Google. Данные аккаунта хранятся в
                защищённом облачном профиле Firebase.
              </p>

              {error && (
                <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-3 text-xs text-red-200 sm:text-sm">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleLogin}
                className="liquid-glass-crimson mt-6 flex min-h-[52px] w-full items-center justify-center gap-3 rounded-full px-6 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 disabled:opacity-60 sm:text-base"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Выполняется вход…</span>
                  </>
                ) : (
                  <>
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#FFFFFF"
                        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                      />
                    </svg>
                    <span>
                      {isTrialIntent
                        ? 'Войти через Google и забрать 5 дней'
                        : 'Войти через Google'}
                    </span>
                  </>
                )}
              </button>

              <div className="my-6 flex items-center gap-3 text-xs text-white/40">
                <span className="h-px flex-1 bg-white/10" />
                <span>или быстрый старт в мессенджере</span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <a
                href={ALPAN_CONFIG.botUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass flex min-h-[48px] w-full items-center justify-between rounded-2xl px-5 py-3 text-sm font-semibold text-white transition hover:border-white/25"
              >
                <span className="flex items-center gap-2.5">
                  <Bot className="h-4 w-4 text-[#FF5C7F]" />
                  <span>Открыть Telegram-бот {ALPAN_CONFIG.botHandle}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/70" />
              </a>
            </div>

            <div className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-white/50">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Защищённое соединение · Firebase Auth + Firestore</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
