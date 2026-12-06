import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey =
  (
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ??
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
  )?.trim() ?? '';

function normalizeSupabaseUrl(value: string): string | null {
  if (!value || value.includes('YOUR-PROJECT-REF')) return null;
  try {
    const parsed = new URL(value);
    const allowedProto = import.meta.env.PROD
      ? parsed.protocol === 'https:'
      : parsed.protocol === 'https:' || parsed.protocol === 'http:';
    if (!allowedProto) return null;
    // Обрезаем случайные пути вроде /rest/v1/
    return parsed.origin;
  } catch {
    return null;
  }
}

function isValidPublicKey(value: string): boolean {
  if (!value || value.includes('YOUR-SUPABASE-ANON')) return false;
  // Защита от случайного встраивания серверного секретного ключа в браузерный бандл
  if (value.startsWith('sb_secret_')) return false;
  return value.length >= 20 && !/\s/.test(value);
}

const normalizedUrl = normalizeSupabaseUrl(rawUrl);

export const isSupabaseConfigured: boolean =
  normalizedUrl !== null && isValidPublicKey(rawAnonKey);

let clientInstance: SupabaseClient | null = null;

if (isSupabaseConfigured && normalizedUrl) {
  clientInstance = createClient(normalizedUrl, rawAnonKey, {
    auth: {
      // sessionStorage вместо localStorage: токен администратора очищается
      // при закрытии вкладки (безопаснее на общем планшете/ПК на ресепшене).
      storage: typeof window !== 'undefined' ? window.sessionStorage : undefined,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'berkut-admin-auth',
    },
  });
}

export const supabase: SupabaseClient | null = clientInstance;
