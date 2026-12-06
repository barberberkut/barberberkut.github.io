import type {
  Barber,
  BookingStatus,
  PreferenceOption,
  ServiceCategory,
  ServiceItem,
} from '../types';

/**
 * Актуальные данные барбершопа «БЕРКУТ»
 * Источники: Яндекс.Бизнес / Яндекс.Карты (oid 22175258080), 2ГИС, виджет записи.
 * Вы можете в любой момент изменить телефон, услуги или список мастеров прямо здесь.
 */
export const BARBERSHOP_INFO = {
  brandName: 'БЕРКУТ',
  brandSubtitle: 'Барбершоп',
  heroHeadline: 'БЕРКУТ — ТЕРРИТОРИЯ ТОЧНОГО СТИЛЯ',
  heroSlogan:
    'Мужские стрижки, моделирование бороды и опасное бритьё в Марьино. Чёткие линии, спокойная атмосфера и точный результат.',
  addressFull: 'Москва, Люблинская улица, 102А, 109369 • этаж\u00A01',
  addressShort: 'Люблинская ул., 102А · этаж\u00A01',
  buildingNote: 'ТЦ «Марьинский пассаж», отдельный вход с улицы',
  district: 'Марьино, Москва',
  postalCode: '109369',
  metro: [
    { name: 'Марьино', walk: '2 мин · 200 м' },
    { name: 'Братиславская', walk: '13 мин · 1 км' },
  ],
  coordinates: {
    lat: 55.652437,
    lng: 37.741853,
  },
  hoursLabel: 'Ежедневно, 10:00 – 22:00',
  openHour: 10,
  closeHour: 22,
  phoneDisplay: '+7 (996) 678-66-82',
  phoneHref: 'tel:+79966786682',
  phoneDigits: '79966786682',
  email: 'barbershop.berkut@gmail.com',
  paymentMethods: ['Банковская карта', 'Наличные', 'Перевод'],
  links: {
    yandexOrg: 'https://yandex.ru/maps/org/22175258080',
    yandexReviews: 'https://yandex.ru/maps/org/berkut/22175258080/reviews/',
    yandexRoute:
      'https://yandex.ru/maps/?ll=37.741853%2C55.652437&mode=routes&rtext=~55.652437%2C37.741853&ruri=~ymapsbm1%3A%2F%2Forg%3Foid%3D22175258080&z=16',
    twoGis: 'https://2gis.ru/moscow/firm/70000001062281063',
    twoGisReviews: 'https://2gis.ru/moscow/firm/70000001062281063/tab/reviews',
    telegram: 'https://t.me/barbershop_berkut',
    whatsapp: 'https://wa.me/79966786682',
  },
  logoWebp: '/berkut-logo.webp',
  logoFallback: '/berkut-logo.jpg',
} as const;

export const SERVICE_CATEGORIES: { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'haircuts', label: 'Стрижки' },
  { id: 'beard', label: 'Борода' },
  { id: 'combos', label: 'Комплексы' },
  { id: 'care', label: 'Уход' },
];

/**
 * Реальный прайс-лист барбершопа «БЕРКУТ» (Люблинская ул., 102А).
 * Источник: актуальный каталог онлайн-записи барбершопа.
 */
export const SERVICES: ServiceItem[] = [
  // Стрижки
  {
    id: 'mens-haircut',
    name: 'Стрижка мужская',
    category: 'haircuts',
    price: 1100,
    duration: 30,
    description: 'Точная форма машинкой и ножницами с учётом роста волос',
    badge: 'Базовая',
  },
  {
    id: 'scissors-haircut',
    name: 'Стрижка ножницами',
    category: 'haircuts',
    price: 1500,
    duration: 30,
    description: 'Классическая и удлинённая форма с детальной проработкой текстуры',
  },
  {
    id: 'kids-haircut',
    name: 'Детская стрижка',
    category: 'haircuts',
    price: 700,
    duration: 30,
    description: 'Для детей до 11 лет включительно',
  },
  {
    id: 'buzz-cut',
    name: 'Стрижка машинкой под одну насадку',
    category: 'haircuts',
    price: 500,
    duration: 15,
    description: 'Ровная короткая длина и аккуратный контур',
  },

  // Борода и бритьё
  {
    id: 'beard-modeling',
    name: 'Моделирование бороды',
    category: 'beard',
    price: 900,
    duration: 30,
    description: 'Подбор геометрии, выведение чётких линий и уход',
  },
  {
    id: 'straight-razor-shave',
    name: 'Бритьё опасным лезвием',
    category: 'beard',
    price: 900,
    duration: 30,
    description: 'Классическое гладкое бритьё с распариванием и успокаивающим уходом',
  },
  {
    id: 'beard-camouflage',
    name: 'Камуфляж бороды',
    category: 'beard',
    price: 700,
    duration: 30,
    description: 'Естественное тонирование без резкой границы отрастания',
  },

  // Комплексы
  {
    id: 'combo-haircut-beard',
    name: 'Стрижка + борода',
    category: 'combos',
    price: 1900,
    duration: 60,
    description: 'Полный мужской комплекс: стрижка и моделирование бороды',
    badge: 'Выбор гостей',
  },
  {
    id: 'combo-haircut-beard-wax',
    name: 'Стрижка + борода + воск',
    category: 'combos',
    price: 2300,
    duration: 60,
    description: 'Максимальный уход: стрижка, борода и удаление волос воском',
  },
  {
    id: 'combo-father-son',
    name: 'Папа + сын',
    category: 'combos',
    price: 1500,
    duration: 60,
    description: 'Две стрижки за один визит (ребёнок до 11 лет)',
  },
  {
    id: 'combo-haircut-wax',
    name: 'Стрижка + воск',
    category: 'combos',
    price: 1400,
    duration: 30,
    description: 'Мужская стрижка и деликатная коррекция воском',
  },
  {
    id: 'combo-beard-wax',
    name: 'Моделирование бороды + воск',
    category: 'combos',
    price: 1300,
    duration: 30,
    description: 'Чёткая форма бороды и чистые контуры воском',
  },
  {
    id: 'combo-scrub-mask',
    name: 'Скраб + маска',
    category: 'combos',
    price: 700,
    duration: 30,
    description: 'Глубокое очищение и восстановление кожи лица',
  },

  // Уход
  {
    id: 'head-camouflage',
    name: 'Камуфляж головы',
    category: 'care',
    price: 1000,
    duration: 30,
    description: 'Деликатное выравнивание оттенка и маскировка седины',
  },
  {
    id: 'waxing',
    name: 'Эпиляция воском',
    category: 'care',
    price: 400,
    duration: 15,
    description: 'Быстрое и чистое удаление лишних волос по зонам',
  },
  {
    id: 'patches',
    name: 'Патчи',
    category: 'care',
    price: 100,
    duration: 15,
    description: 'Освежающий уход под глаза во время стрижки',
  },
];

/**
 * Список мастеров без стоковых фото и выдуманных регалий.
 * Когда будут готовы реальные снимки, положите их в /public/barbers/
 * и укажите photoUrl: '/barbers/имя.jpg'.
 */
export const ANY_BARBER: Barber = {
  id: 'any',
  name: 'Любой мастер',
  initials: 'Б',
  role: 'Быстрый подбор',
  focus: 'Покажем все доступные окна',
  isAny: true,
};

export const BARBERS: Barber[] = [
  {
    id: 'kemran',
    name: 'Кемран',
    initials: 'КМ',
    role: 'Барбер',
    focus: 'Стрижки · фейд · борода',
  },
  {
    id: 'khusen',
    name: 'Хусен',
    initials: 'ХВ',
    role: 'Про-барбер',
    focus: 'Стрижки · борода · опасная бритва',
  },
  {
    id: 'shukhrat',
    name: 'Шухрат',
    initials: 'ШР',
    role: 'Барбер',
    focus: 'Классика · комплексы · камуфляж',
  },
];

export const ALL_BARBER_CHOICES: Barber[] = [ANY_BARBER, ...BARBERS];

/**
 * Временные слоты в рамках графика работы 10:00 – 22:00 (последний старт — 21:00).
 */
export const TIME_SLOTS: { label: string; period: 'morning' | 'day' | 'evening' }[] = [
  { label: '10:00', period: 'morning' },
  { label: '10:30', period: 'morning' },
  { label: '11:00', period: 'morning' },
  { label: '11:30', period: 'morning' },
  { label: '12:00', period: 'day' },
  { label: '12:30', period: 'day' },
  { label: '13:00', period: 'day' },
  { label: '13:30', period: 'day' },
  { label: '14:00', period: 'day' },
  { label: '14:30', period: 'day' },
  { label: '15:00', period: 'day' },
  { label: '15:30', period: 'day' },
  { label: '16:00', period: 'day' },
  { label: '16:30', period: 'day' },
  { label: '17:00', period: 'day' },
  { label: '17:30', period: 'evening' },
  { label: '18:00', period: 'evening' },
  { label: '18:30', period: 'evening' },
  { label: '19:00', period: 'evening' },
  { label: '19:30', period: 'evening' },
  { label: '20:00', period: 'evening' },
  { label: '20:30', period: 'evening' },
  { label: '21:00', period: 'evening' },
];

export const TIME_PERIOD_LABELS: Record<'morning' | 'day' | 'evening', string> = {
  morning: 'Утро',
  day: 'День',
  evening: 'Вечер',
};

export const PREFERENCE_OPTIONS: PreferenceOption[] = [
  { id: 'coffee', label: 'Кофе', shortLabel: 'Кофе' },
  { id: 'silence', label: 'Тишина / без разговоров', shortLabel: 'Тишина' },
  { id: 'consultation', label: 'Консультация по форме', shortLabel: 'Консультация' },
];

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  {
    label: string;
    badgeClass: string;
    dot: string;
  }
> = {
  new: {
    label: 'Новая',
    badgeClass:
      'bg-[#A66E28]/15 text-[#7D511B] border-[#A66E28]/35 dark:bg-[#C88A3B]/20 dark:text-[#E6B26D] dark:border-[#C88A3B]/40',
    dot: 'bg-[#C88A3B]',
  },
  confirmed: {
    label: 'Подтверждена',
    badgeClass:
      'bg-emerald-600/10 text-emerald-800 border-emerald-600/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/35',
    dot: 'bg-emerald-500',
  },
  completed: {
    label: 'Выполнена',
    badgeClass:
      'bg-sky-600/10 text-sky-800 border-sky-600/30 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/35',
    dot: 'bg-sky-500',
  },
  cancelled: {
    label: 'Отменена',
    badgeClass:
      'bg-rose-600/10 text-rose-800 border-rose-600/30 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/35',
    dot: 'bg-rose-500',
  },
};

export function formatPrice(amount: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(Math.round(amount))} ₽`;
}
