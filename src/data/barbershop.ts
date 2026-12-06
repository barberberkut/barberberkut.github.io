import type {
  Barber,
  BookingStatus,
  PreferenceOption,
  ServiceCategory,
  ServiceItem,
} from '../types';

export const BARBERSHOP_INFO = {
  brandName: 'БЕРКУТ',
  brandSubtitle: 'Барбершоп',
  heroHeadline: 'Мужские стрижки и бритьё в Марьино',
  heroSlogan: 'Точная форма, моделирование бороды и опасное бритьё без лишней суеты.',
  addressFull: 'Москва, Люблинская ул., 102А, 109369, этаж\u00A01',
  addressShort: 'Люблинская ул., 102А, этаж\u00A01',
  buildingNote: 'ТЦ «Марьинский пассаж», вход с улицы',
  district: 'Марьино, Москва',
  postalCode: '109369',
  metro: [
    { name: 'Марьино', walk: '2 мин' },
    { name: 'Братиславская', walk: '13 мин' },
  ],
  coordinates: {
    lat: 55.652437,
    lng: 37.741853,
  },
  hoursLabel: 'Ежедневно, 10:00–22:00',
  openHour: 10,
  closeHour: 22,
  phoneDisplay: '+7 (996) 678-66-82',
  phoneHref: 'tel:+79966786682',
  phoneDigits: '79966786682',
  email: 'barbershop.berkut@gmail.com',
  paymentMethods: ['Карта', 'наличные', 'перевод'],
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

export const SERVICES: ServiceItem[] = [
  // Стрижки
  {
    id: 'mens-haircut',
    name: 'Стрижка мужская',
    category: 'haircuts',
    price: 1100,
    duration: 30,
    description: 'Машинкой и ножницами',
  },
  {
    id: 'scissors-haircut',
    name: 'Стрижка ножницами',
    category: 'haircuts',
    price: 1500,
    duration: 30,
    description: 'Классическая и удлинённая форма',
  },
  {
    id: 'kids-haircut',
    name: 'Детская стрижка',
    category: 'haircuts',
    price: 700,
    duration: 30,
    description: 'До 11 лет',
  },
  {
    id: 'buzz-cut',
    name: 'Машинкой под одну насадку',
    category: 'haircuts',
    price: 500,
    duration: 15,
    description: 'Ровная длина и окантовка',
  },

  // Борода и бритьё
  {
    id: 'beard-modeling',
    name: 'Моделирование бороды',
    category: 'beard',
    price: 900,
    duration: 30,
    description: 'Форма, окантовка и уход',
  },
  {
    id: 'straight-razor-shave',
    name: 'Бритьё опасным лезвием',
    category: 'beard',
    price: 900,
    duration: 30,
    description: 'С распариванием и уходом',
  },
  {
    id: 'beard-camouflage',
    name: 'Камуфляж бороды',
    category: 'beard',
    price: 700,
    duration: 30,
    description: 'Тонирование седины',
  },

  // Комплексы
  {
    id: 'combo-haircut-beard',
    name: 'Стрижка + борода',
    category: 'combos',
    price: 1900,
    duration: 60,
  },
  {
    id: 'combo-haircut-beard-wax',
    name: 'Стрижка + борода + воск',
    category: 'combos',
    price: 2300,
    duration: 60,
  },
  {
    id: 'combo-father-son',
    name: 'Папа + сын',
    category: 'combos',
    price: 1500,
    duration: 60,
    description: 'Ребёнок до 11 лет',
  },
  {
    id: 'combo-haircut-wax',
    name: 'Стрижка + воск',
    category: 'combos',
    price: 1400,
    duration: 30,
  },
  {
    id: 'combo-beard-wax',
    name: 'Моделирование бороды + воск',
    category: 'combos',
    price: 1300,
    duration: 30,
  },
  {
    id: 'combo-scrub-mask',
    name: 'Скраб + маска',
    category: 'combos',
    price: 700,
    duration: 30,
    description: 'Очищение кожи лица',
  },

  // Уход
  {
    id: 'head-camouflage',
    name: 'Камуфляж головы',
    category: 'care',
    price: 1000,
    duration: 30,
    description: 'Тонирование седины',
  },
  {
    id: 'waxing',
    name: 'Эпиляция воском',
    category: 'care',
    price: 400,
    duration: 15,
  },
  {
    id: 'patches',
    name: 'Патчи',
    category: 'care',
    price: 100,
    duration: 15,
  },
];

export const ANY_BARBER: Barber = {
  id: 'any',
  name: 'Любой мастер',
  initials: '—',
  role: 'Все окна',
  focus: 'Ближайшее время',
  isAny: true,
};

export const BARBERS: Barber[] = [
  {
    id: 'kemran',
    name: 'Кемран',
    initials: 'КМ',
    role: 'Барбер',
    focus: 'Стрижки, фейд, борода',
  },
  {
    id: 'khusen',
    name: 'Хусен',
    initials: 'ХВ',
    role: 'Про-барбер',
    focus: 'Стрижки, борода, опасная бритва',
  },
  {
    id: 'shukhrat',
    name: 'Шухрат',
    initials: 'ШР',
    role: 'Барбер',
    focus: 'Классика, комплексы, камуфляж',
  },
];

export const ALL_BARBER_CHOICES: Barber[] = [ANY_BARBER, ...BARBERS];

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
  { id: 'silence', label: 'Без разговоров', shortLabel: 'Тишина' },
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
      'bg-gradient-to-bl from-black via-black/80 to-black/50 border-t border-r border-black/80 text-white dark:from-white dark:via-white/80 dark:to-white/50 dark:border-white/90 dark:text-[#060606]',
    dot: 'bg-white dark:bg-black',
  },
  confirmed: {
    label: 'Подтверждена',
    badgeClass:
      'bg-gradient-to-bl from-black/15 via-black/5 to-transparent border-t border-r border-black/30 text-[#0A0A0A] dark:from-white/20 dark:via-white/10 dark:to-transparent dark:border-white/35 dark:text-white',
    dot: 'bg-black dark:bg-white',
  },
  completed: {
    label: 'Выполнена',
    badgeClass:
      'bg-gradient-to-bl from-black/5 to-transparent border-t border-r border-black/10 text-zinc-600 dark:from-white/10 dark:to-transparent dark:border-white/15 dark:text-zinc-300',
    dot: 'bg-zinc-500',
  },
  cancelled: {
    label: 'Отменена',
    badgeClass:
      'bg-transparent border-t border-r border-black/10 text-zinc-400 line-through dark:border-white/10 dark:text-zinc-500',
    dot: 'bg-zinc-400 dark:bg-zinc-600',
  },
};

export function formatPrice(amount: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(Math.round(amount))} ₽`;
}
