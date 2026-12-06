import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

function isValidSupabaseUrl(value: string): boolean {
  if (!value || value.includes('YOUR-PROJECT-REF')) return false;
  try {
    const parsed = new URL(value);
    // В production разрешаем только HTTPS
    if (import.meta.env.PROD) {
      return parsed.protocol === 'https:';
    }
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidAnonKey(value: string): boolean {
  if (!value || value.includes('YOUR-SUPABASE-ANON')) return false;
  return value.length >= 20 && !/\s/.test(value);
}

export const isSupabaseConfigured: boolean =
  isValidSupabaseUrl(rawUrl) && isValidAnonKey(rawAnonKey);

let clientInstance: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  clientInstance = createClient(rawUrl, rawAnonKey, {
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
