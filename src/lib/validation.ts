const CONTROL_AND_UNSAFE_RE = /[\u0000-\u001F\u007F<>{}[\]`$\\;]/g;
const NAME_ALLOWED_RE = /[^a-zA-Zа-яА-ЯёЁ\s\-']/g;
const MULTI_SPACE_RE = /\s+/g;

/**
 * Очищает имя клиента от спецсимволов, HTML-тегов и лишних пробелов.
 */
export function sanitizeClientName(raw: string): string {
  return raw
    .replace(CONTROL_AND_UNSAFE_RE, '')
    .replace(NAME_ALLOWED_RE, '')
    .replace(MULTI_SPACE_RE, ' ')
    .trim()
    .slice(0, 60);
}

/**
 * Мягкая очистка имени во время ввода (сохраняет пробел между словами).
 */
export function filterNameInput(raw: string): string {
  return raw
    .replace(CONTROL_AND_UNSAFE_RE, '')
    .replace(NAME_ALLOWED_RE, '')
    .slice(0, 60);
}

/**
 * Очищает произвольный комментарий от спецсимволов и HTML.
 */
export function sanitizeComment(raw: string): string {
  return raw
    .replace(CONTROL_AND_UNSAFE_RE, '')
    .replace(MULTI_SPACE_RE, ' ')
    .trim()
    .slice(0, 200);
}

/**
 * Извлекает российские 11 цифр телефона (нормализуя 8... или 9... -> 7...).
 */
export function extractRuPhoneDigits(raw: string): string {
  const digitsOnly = raw.replace(/\D/g, '');
  if (!digitsOnly) return '';

  if (digitsOnly.startsWith('8')) {
    return ('7' + digitsOnly.slice(1)).slice(0, 11);
  }
  if (digitsOnly.startsWith('7')) {
    return digitsOnly.slice(0, 11);
  }
  if (digitsOnly.startsWith('9') || digitsOnly.startsWith('4') || digitsOnly.startsWith('3')) {
    return ('7' + digitsOnly).slice(0, 11);
  }
  return ('7' + digitsOnly).slice(0, 11);
}

/**
 * Форматирует телефон в маску `+7 (999) 123-45-67`.
 */
export function formatRuPhoneMask(raw: string): string {
  const digits = extractRuPhoneDigits(raw);
  if (!digits) return '';

  const local = digits.slice(1); // до 10 цифр после +7
  let result = '+7';
  if (local.length > 0) {
    result += ` (${local.slice(0, 3)}`;
  }
  if (local.length >= 3) {
    result += ')';
  }
  if (local.length > 3) {
    result += ` ${local.slice(3, 6)}`;
  }
  if (local.length > 6) {
    result += `-${local.slice(6, 8)}`;
  }
  if (local.length > 8) {
    result += `-${local.slice(8, 10)}`;
  }
  return result;
}

/**
 * Возвращает чистый номер формата `+7XXXXXXXXXX` для записи в БД.
 */
export function normalizePhoneForDb(raw: string): string {
  const digits = extractRuPhoneDigits(raw);
  return digits.length === 11 && digits.startsWith('7') ? `+${digits}` : '';
}

/**
 * Красиво отображает сохранённый номер `+79966786682` -> `+7 (996) 678-66-82`.
 */
export function displayPhone(phone: string): string {
  const formatted = formatRuPhoneMask(phone);
  return formatted || phone;
}

/**
 * Строгая валидация российского номера перед отправкой.
 */
export function validateRuPhone(raw: string): string | null {
  const normalized = normalizePhoneForDb(raw);
  if (!normalized || !/^\+7[0-9]{10}$/.test(normalized)) {
    return 'Введите полный номер телефона: 10 цифр после +7';
  }
  const secondDigit = normalized[2];
  if (!['3', '4', '8', '9'].includes(secondDigit)) {
    return 'Проверьте код оператора / города после +7';
  }
  // Отсекаем очевидный мусор вроде +70000000000 или +79999999999 (10 одинаковых цифр)
  const local = normalized.slice(2);
  if (/^(\d)\1{9}$/.test(local)) {
    return 'Укажите реальный номер для подтверждения записи';
  }
  return null;
}

export function validateClientName(raw: string): string | null {
  const clean = sanitizeClientName(raw);
  if (clean.length < 2) {
    return 'Укажите ваше имя (минимум 2 буквы)';
  }
  if (clean.length > 60) {
    return 'Имя слишком длинное (максимум 60 символов)';
  }
  return null;
}

/**
 * Криптостойкая генерация читаемого кода пропуска `BRK-XXXXXX`
 * (исключены похожие символы 0/O/1/I).
 */
export function generateBookingCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `BRK-${suffix}`;
}

export function generateLocalUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
