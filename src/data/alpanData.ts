export const ALPAN_CONFIG = {
  brandName: 'ALPAN',
  botHandle: '@AlpanVPNrobot',
  botUrl: 'https://t.me/AlpanVPNrobot?start=alpan',
  channelHandle: '@alpanvpn',
  channelUrl: 'https://t.me/alpanvpn',
  supportHandle: '@AlpanSupport',
  supportUrl: 'https://t.me/AlpanSupport',
  instagramHandle: '@alpanapp',
  instagramUrl: 'https://instagram.com/alpanapp',
  logoPath: './logo.png',
  botScreenshotPath: './assets/aistudio/image_55e1fda0.png',
  serversScreenshotPath: './assets/aistudio/image_6dc30059.png',
  glbPrimaryUrl: 'https://cdn.jsdelivr.net/gh/alpanvpn/3dmodd@main/iphone_17_pro.glb',
  glbFallbackUrl: 'https://raw.githubusercontent.com/alpanvpn/3dmodd/main/iphone_17_pro.glb',
  extraDeviceMonthlyPrice: 67,
  baseDevicesIncluded: 3,
} as const;

export interface FeatureItem {
  num: string;
  title: string;
  desc: string;
  detail: string;
}

export const FEATURES_LIST: FeatureItem[] = [
  {
    num: '01',
    title: 'YouTube без рекламы',
    desc: 'Вся реклама вырезается на стороне сервера до того, как ролик попадёт на экран — работает даже на Smart TV.',
    detail: '4K HDR без пауз и интеграционных вставок прероллов',
  },
  {
    num: '02',
    title: 'Серверы для нейросетей',
    desc: 'Выделенные чистые европейские IP-адреса открывают ChatGPT, Claude и Google Gemini без ошибок региона.',
    detail: 'Швеция, Нидерланды и Финляндия с чистой репутацией',
  },
  {
    num: '03',
    title: 'Банки работают',
    desc: 'Российские банки, Госуслуги, маркетплейсы и локальные сервисы автоматически идут напрямую мимо VPN.',
    detail: 'Не нужно выключать соединение перед переводом или заказом',
  },
  {
    num: '04',
    title: 'Подключение в 1 тап',
    desc: 'Мгновенный импорт подписки в Happ или INCY по одной кнопке — ничего копировать и настраивать вручную не нужно.',
    detail: 'iOS, Android, Windows, macOS, Android TV',
  },
  {
    num: '05',
    title: 'Автовыбор сервера',
    desc: 'Умный клиент сам тестирует задержку до всех узлов и автоматически держит самое быстрое соединение.',
    detail: 'Переключение между узлами без обрыва звонка',
  },
  {
    num: '06',
    title: 'Поддержка в Telegram',
    desc: 'Живые инженеры на связи в @AlpanSupport — помогут настроить любой роутер, приставку или смартфон.',
    detail: 'Среднее время ответа в чате — до 5 минут',
  },
];

export interface ServerCountry {
  id: string;
  flag: string;
  country: string;
  city: string;
  pingMs: number;
  protocol: string;
  tag?: string;
  loadPercent: number;
}

export const SERVER_NETWORK: ServerCountry[] = [
  {
    id: 'fi',
    flag: '🇫🇮',
    country: 'Финляндия',
    city: 'Хельсинки · Узел антиглушилки',
    pingMs: 38,
    protocol: 'VLESS · REALITY',
    tag: 'Минимальный пинг',
    loadPercent: 34,
  },
  {
    id: 'se',
    flag: '🇸🇪',
    country: 'Швеция',
    city: 'Стокгольм · Оптимизировано для Gemini',
    pingMs: 36,
    protocol: 'VLESS · REALITY',
    tag: 'Gemini & Claude',
    loadPercent: 28,
  },
  {
    id: 'pl',
    flag: '🇵🇱',
    country: 'Польша',
    city: 'Варшава · Резервный канал',
    pingMs: 49,
    protocol: 'VLESS · REALITY',
    loadPercent: 41,
  },
  {
    id: 'nl',
    flag: '🇳🇱',
    country: 'Нидерланды',
    city: 'Амстердам · 10 Гбит/с',
    pingMs: 54,
    protocol: 'VLESS · REALITY',
    tag: 'YouTube 4K',
    loadPercent: 46,
  },
  {
    id: 'de',
    flag: '🇩🇪',
    country: 'Германия',
    city: 'Франкфурт · Основная магистраль',
    pingMs: 52,
    protocol: 'VLESS · REALITY',
    loadPercent: 39,
  },
  {
    id: 'fr',
    flag: '🇫🇷',
    country: 'Франция',
    city: 'Париж · Чистый IP-пул',
    pingMs: 61,
    protocol: 'VLESS · REALITY',
    loadPercent: 25,
  },
  {
    id: 'gb',
    flag: '🇬🇧',
    country: 'Великобритания',
    city: 'Лондон · Стриминг и ИИ',
    pingMs: 64,
    protocol: 'VLESS · REALITY',
    loadPercent: 31,
  },
  {
    id: 'ee',
    flag: '🇪🇪',
    country: 'Эстония',
    city: 'Таллин · Быстрый старт',
    pingMs: 34,
    protocol: 'VLESS · REALITY',
    loadPercent: 22,
  },
];

export interface ComparisonRow {
  criterion: string;
  alpan: string;
  freeVpn: string;
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    criterion: 'Обход глушилок и белых списков',
    alpan: 'Встроенный обход ограничений и стабильный канал',
    freeVpn: 'Блокируется сразу или рвёт соединение',
  },
  {
    criterion: 'YouTube без рекламы',
    alpan: 'Вырезается на сервере автоматически',
    freeVpn: 'Реклама остаётся, видео буферизируется',
  },
  {
    criterion: 'Нейросети (ChatGPT, Claude, Gemini)',
    alpan: 'Работают без ошибок региона и капчи',
    freeVpn: 'Чёрные списки IP, постоянные блокировки',
  },
  {
    criterion: 'Банки, Госуслуги и маркетплейсы',
    alpan: 'Идут напрямую мимо VPN без отключений',
    freeVpn: 'Не открываются или просят подтверждение',
  },
  {
    criterion: 'Трафик и скорость',
    alpan: 'Полный безлимит без урезания канала',
    freeVpn: 'Лимиты 500 МБ – 10 ГБ и низкая скорость',
  },
  {
    criterion: 'Поддержка',
    alpan: 'Быстрый ответ инженера в @AlpanSupport',
    freeVpn: 'Отсутствует или только боты-отписки',
  },
];

export interface PricingTier {
  id: '1m' | '3m' | '6m' | '12m';
  paidMonths: number;
  bonusMonths: number;
  title: string;
  badge?: string;
  basePriceFor3Devices: number;
  ctaLabel: string;
  highlight?: boolean;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: '1m',
    paidMonths: 1,
    bonusMonths: 0,
    title: '1 месяц',
    basePriceFor3Devices: 200,
    ctaLabel: 'Выбрать 1 месяц',
  },
  {
    id: '3m',
    paidMonths: 3,
    bonusMonths: 1,
    title: '3 месяца + 1 в подарок',
    badge: '+1 месяц бесплатно',
    basePriceFor3Devices: 600,
    ctaLabel: 'Оформить 4 месяца',
  },
  {
    id: '6m',
    paidMonths: 6,
    bonusMonths: 2,
    title: '6 месяцев + 2 в подарок',
    badge: '+2 месяца бесплатно',
    basePriceFor3Devices: 1200,
    ctaLabel: 'Оформить 8 месяцев',
  },
  {
    id: '12m',
    paidMonths: 12,
    bonusMonths: 4,
    title: '12 месяцев + 4 в подарок',
    badge: 'Максимум выгоды · +4 мес',
    basePriceFor3Devices: 2400,
    ctaLabel: 'Взять выгоднее всего',
    highlight: true,
  },
];

export function calculateTierPricing(tier: PricingTier, deviceCount: number) {
  const extraDevices = Math.max(0, deviceCount - ALPAN_CONFIG.baseDevicesIncluded);
  const extraPerMonth = extraDevices * ALPAN_CONFIG.extraDeviceMonthlyPrice;
  const monthlyRate = Math.round(tier.basePriceFor3Devices / tier.paidMonths) + extraPerMonth;
  const totalPrice = tier.basePriceFor3Devices + extraPerMonth * tier.paidMonths;
  const totalMonths = tier.paidMonths + tier.bonusMonths;
  const effectiveMonthly = Math.round(totalPrice / totalMonths);
  const withoutGiftTotal = monthlyRate * totalMonths;
  const savings = Math.max(0, withoutGiftTotal - totalPrice);
  const discountPercent = withoutGiftTotal > 0 ? Math.round((savings / withoutGiftTotal) * 100) : 0;

  return {
    extraDevices,
    monthlyRate,
    totalPrice,
    totalMonths,
    effectiveMonthly,
    savings,
    discountPercent,
  };
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Чем сайт отличается от бота?',
    answer:
      'Ничем по балансу и срокам: сайт, Mini App и Telegram-бот @AlpanVPNrobot работают с одним аккаунтом. На сайте удобно смотреть статусы серверов, управлять привязанными устройствами, получать QR-код и продлевать подписку без перехода в мессенджер.',
  },
  {
    question: 'Есть ли обход глушилок и белых списков?',
    answer:
      'Да. В инфраструктуру ALPAN уже встроены механизмы обхода глушилок и «белых списков» поверх протокола VLESS · REALITY, поэтому подключение остаётся стабильным даже при жёстких региональных ограничениях.',
  },
  {
    question: 'Работают ли банки и Госуслуги?',
    answer:
      'Да. В конфигурации ALPAN уже настроена умная маршрутизация: российские банки, Госуслуги, маркетплейсы, службы доставки и локальные сайты идут напрямую с вашего IP, поэтому ничего не блокируется и не нужно отключать VPN.',
  },
  {
    question: 'Сколько устройств можно подключить?',
    answer:
      'В базовую подписку уже включены 3 устройства одновременно (например, телефон, ноутбук и Smart TV). Вы можете расширить лимит от 3 до 10 слотов прямо в калькуляторе тарифов или в личном кабинете за 67 ₽/мес за каждое дополнительное устройство.',
  },
  {
    question: 'Что если не понравится?',
    answer:
      'Новым пользователям мы даём 5 полных дней бесплатно без привязки банковской карты. Если сервис не подойдёт, вы просто не продлеваете подписку — никаких скрытых списаний и автопродлений без вашего согласия.',
  },
];

export const MARQUEE_PLATFORMS = [
  { label: 'YouTube без рекламы', tag: '4K без пауз' },
  { label: 'ChatGPT', tag: 'ИИ без блока' },
  { label: 'Instagram', tag: 'Лента и Reels' },
  { label: 'Звонки WhatsApp', tag: 'Чистый голос' },
  { label: 'Discord', tag: 'Голосовые каналы' },
  { label: 'TikTok', tag: 'Новые рекомендации' },
];
