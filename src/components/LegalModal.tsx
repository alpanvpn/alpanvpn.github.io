import React from 'react';
import { X } from 'lucide-react';

interface LegalModalProps {
  type: 'terms' | 'privacy' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ type, onClose }) => {
  if (!type) return null;

  const isTerms = type === 'terms';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="liquid-glass w-full max-w-2xl rounded-3xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#FF4D72]">
              ДОКУМЕНТЫ ALPAN
            </p>
            <h3 className="font-display mt-1 text-xl font-extrabold text-white sm:text-2xl">
              {isTerms ? 'Пользовательское соглашение' : 'Политика конфиденциальности'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/75 transition hover:bg-white/10 hover:text-white"
            aria-label="Закрыть окно"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 max-h-[60vh] space-y-4 overflow-y-auto pr-1 text-sm leading-relaxed text-white/75">
          {isTerms ? (
            <>
              <p>
                Настоящее соглашение регулирует порядок использования сервиса защищённого
                сетевого доступа ALPAN, включая веб-сайт, Telegram-бота @AlpanVPNrobot и
                клиентские приложения.
              </p>
              <p>
                <strong className="text-white">1. Доступ и устройства.</strong> Базовая
                подписка предоставляет одновременный доступ до 3 устройств с возможностью
                расширения до 10 слотов. Дни, полученные по акции или промокоду,
                суммируются с текущим сроком действия подписки.
              </p>
              <p>
                <strong className="text-white">2. Тестовый период.</strong> Новым
                пользователям предоставляется 5 дней бесплатного тестирования без
                привязки банковской карты и автоматических списаний.
              </p>
              <p>
                <strong className="text-white">3. Поддержка.</strong> Технические вопросы и
                запросы по настройке принимаются через службу поддержки @AlpanSupport.
              </p>
            </>
          ) : (
            <>
              <p>
                Сервис ALPAN придерживается принципа минимального хранения технических
                данных и не ведёт журналы посещённых сайтов, DNS-запросов или содержимого
                передаваемого трафика.
              </p>
              <p>
                <strong className="text-white">1. Данные аккаунта.</strong> Для
                синхронизации подписки между сайтом и Telegram-ботом @AlpanVPNrobot
                используется идентификатор пользователя, email (при входе по почте) и
                уникальный ключ подписки.
              </p>
              <p>
                <strong className="text-white">2. Устройства.</strong> В личном кабинете
                отображается список активных слотов для удобной отвязки неиспользуемых
                устройств в любой момент.
              </p>
              <p>
                <strong className="text-white">3. Локальное хранение.</strong> Настройки
                веб-интерфейса сохраняются локально в вашем браузере и могут быть очищены
                при выходе из аккаунта.
              </p>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="liquid-glass-crimson min-h-[44px] rounded-full px-6 py-2.5 text-sm font-bold text-white transition"
          >
            Понятно
          </button>
        </div>
      </div>
    </div>
  );
};
