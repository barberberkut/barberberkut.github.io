import type {
  Barber,
  BookingStatus,
  PreferenceOption,
  ServiceCategory,
  ServiceItem,
  WorkPhoto,
} from '../types';

export const BARBERSHOP_INFO = {
  brandName: 'БЕРКУТ',
  brandSubtitle: 'Барбершоп',
  heroHeadline: 'БЕРКУТ · Мужские стрижки и бритьё в Марьино',
  addressOneLine: 'Люблинская ул., 102А · ТЦ «Марьинский пассаж» · 10:00–22:00',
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
    yandexGallery: 'https://yandex.ru/maps/org/berkut/22175258080/gallery/',
    yandexReviews: 'https://yandex.ru/maps/org/berkut/22175258080/reviews/',
    yandexRoute:
      'https://yandex.ru/maps/?ll=37.741853%2C55.652437&mode=routes&rtext=~55.652437%2C37.741853&ruri=~ymapsbm1%3A%2F%2Forg%3Foid%3D22175258080&z=16',
    twoGis: 'https://2gis.ru/moscow/firm/70000001062281063',
    twoGisReviews: 'https://2gis.ru/moscow/firm/70000001062281063/tab/reviews',
    telegram: 'https://t.me/barbershop_berkut',
    whatsapp: 'https://wa.me/79966786682',
    sonlineWidget: 'https://widget.sonline.su/ru/services/?placeid=175183665',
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
    badge: 'Часто',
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
    badge: 'Часто',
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
    badge: 'Хит',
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

/**
 * 8 реальных примеров работ барбершопа «БЕРКУТ» (Люблинская ул., 102А)
 * из официальной карточки на Яндекс.Картах, локально оптимизированных в WebP.
 */
export const WORK_PHOTOS: WorkPhoto[] = [
  {
    id: 'work-01',
    indexLabel: '01',
    src: '/works/work-01.webp',
    title: 'Стрижка и борода',
    subtitle: 'Фейд, чёткий контур',
    alt: 'Пример работы БЕРКУТ: мужская стрижка с фейдом и оформлением бороды',
    serviceId: 'combo-haircut-beard',
    width: 720,
    height: 960,
  },
  {
    id: 'work-02',
    indexLabel: '02',
    src: '/works/work-02.webp',
    title: 'Скин-фейд',
    subtitle: 'Плавный переход',
    alt: 'Пример работы БЕРКУТ: скин-фейд с плавным переходом и текстурным верхом',
    serviceId: 'mens-haircut',
    width: 720,
    height: 960,
  },
  {
    id: 'work-03',
    indexLabel: '03',
    src: '/works/work-03.webp',
    title: 'Фейд и борода',
    subtitle: 'Контур и укладка',
    alt: 'Пример работы БЕРКУТ: мужская стрижка фейд и моделирование бороды',
    serviceId: 'combo-haircut-beard',
    width: 720,
    height: 960,
  },
  {
    id: 'work-04',
    indexLabel: '04',
    src: '/works/work-04.webp',
    title: 'Высокий фейд',
    subtitle: 'Короткая форма',
    alt: 'Пример работы БЕРКУТ: короткая мужская стрижка с высоким фейдом',
    serviceId: 'mens-haircut',
    width: 720,
    height: 960,
  },
  {
    id: 'work-05',
    indexLabel: '05',
    src: '/works/work-05.webp',
    title: 'Моделирование бороды',
    subtitle: 'Форма и бритьё',
    alt: 'Пример работы БЕРКУТ: моделирование длинной бороды и бритьё',
    serviceId: 'beard-modeling',
    width: 720,
    height: 960,
  },
  {
    id: 'work-06',
    indexLabel: '06',
    src: '/works/work-06.webp',
    title: 'Текстурный кроп',
    subtitle: 'Ровная линия лба',
    alt: 'Пример работы БЕРКУТ: текстурный кроп с чистой окантовкой и фейдом',
    serviceId: 'mens-haircut',
    width: 720,
    height: 960,
  },
  {
    id: 'work-07',
    indexLabel: '07',
    src: '/works/work-07.webp',
    title: 'Короткий кроп',
    subtitle: 'Фейд и окантовка',
    alt: 'Пример работы БЕРКУТ: короткий текстурный кроп с плавным фейдом',
    serviceId: 'mens-haircut',
    width: 720,
    height: 960,
  },
  {
    id: 'work-08',
    indexLabel: '08',
    src: '/works/work-08.webp',
    title: 'Текстурная стрижка',
    subtitle: 'Ножницы и тэйпер',
    alt: 'Пример работы БЕРКУТ: удлинённая текстурная мужская стрижка ножницами',
    serviceId: 'scissors-haircut',
    width: 720,
    height: 960,
  },
];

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
      'border border-[#B5792E] bg-[#B5792E] text-[#FFFFFF] dark:border-[#C88A3B] dark:bg-[#C88A3B] dark:text-[#0A0A0B]',
    dot: 'bg-[#FFFFFF] dark:bg-[#0A0A0B]',
  },
  confirmed: {
    label: 'Подтверждена',
    badgeClass:
      'border border-[#18181B] bg-[#18181B] text-[#FFFFFF] dark:border-[#3A3A42] dark:bg-[#24242A] dark:text-[#F4F4F5]',
    dot: 'bg-[#FFFFFF] dark:bg-[#F4F4F5]',
  },
  completed: {
    label: 'Выполнена',
    badgeClass:
      'border border-[#DDD8CE] bg-[#F4F1EA] text-[#57534E] dark:border-[#28282E] dark:bg-[#1B1B1F] dark:text-[#A1A1AA]',
    dot: 'bg-[#78716C] dark:bg-[#A1A1AA]',
  },
  cancelled: {
    label: 'Отменена',
    badgeClass:
      'border border-[#E4E0D8] bg-[#FAF8F4] text-[#8C857B] line-through dark:border-[#222226] dark:bg-[#0E0E10] dark:text-[#66666F]',
    dot: 'bg-[#8C857B] dark:bg-[#66666F]',
  },
};

export function formatPrice(amount: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(Math.round(amount))} ₽`;
}
