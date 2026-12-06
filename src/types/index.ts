export type Theme = 'dark' | 'light';

export type ServiceCategory = 'all' | 'haircuts' | 'beard' | 'combos' | 'care';

export interface ServiceItem {
  id: string;
  name: string;
  category: Exclude<ServiceCategory, 'all'>;
  price: number;
  duration: number; // минуты
  description?: string;
  badge?: string;
}

export interface Barber {
  id: string;
  name: string;
  initials: string;
  role: string;
  focus: string;
  isAny?: boolean;
  /**
   * Подставьте путь к реальному фото мастера (например, '/barbers/kemran.jpg').
   * Пока undefined — показывается минималистичная монограмма с плашкой «Фото мастера».
   */
  photoUrl?: string;
}

export type BookingStatus = 'new' | 'confirmed' | 'completed' | 'cancelled';

export interface BookedServiceSnapshot {
  id: string;
  name: string;
  price: number;
  duration: number;
}

export interface BookingRecord {
  id: string;
  booking_code: string;
  client_name: string;
  client_phone: string;
  barber_id: string;
  barber_name: string;
  booking_date: string; // YYYY-MM-DD
  booking_time: string; // HH:MM
  services: BookedServiceSnapshot[];
  total_price: number;
  duration_minutes: number;
  preferences: string[];
  comment: string;
  status: BookingStatus;
  created_at: string;
  updated_at?: string;
}

export interface CreateBookingInput {
  client_name: string;
  client_phone: string;
  barber_id: string;
  barber_name: string;
  booking_date: string;
  booking_time: string;
  services: BookedServiceSnapshot[];
  total_price: number;
  duration_minutes: number;
  preferences: string[];
  comment: string;
}

export interface BookedSlot {
  barber_id: string;
  booking_time: string;
  duration_minutes: number;
}

export interface PreferenceOption {
  id: string;
  label: string;
  shortLabel: string;
}

export interface WorkPhoto {
  id: string;
  indexLabel: string;
  src: string;
  title: string;
  subtitle: string;
  alt: string;
  serviceId: string;
  width: number;
  height: number;
}
