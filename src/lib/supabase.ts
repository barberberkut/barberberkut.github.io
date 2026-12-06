import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

function isValidHttpUrl(value: string): boolean {
  if (!value || value.includes('YOUR-PROJECT-REF')) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidAnonKey(value: string): boolean {
  if (!value || value.includes('YOUR-SUPABASE-ANON')) return false;
  return value.length >= 20;
}

export const isSupabaseConfigured: boolean =
  isValidHttpUrl(rawUrl) && isValidAnonKey(rawAnonKey);

let clientInstance: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  clientInstance = createClient(rawUrl, rawAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'berkut-admin-auth',
    },
  });
} else {
  console.warn(
    '[БЕРКУТ] Supabase не настроен (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY не заданы в .env). ' +
      'Запущен безопасный локальный fallback-режим (записи сохраняются только в localStorage этого браузера). ' +
      'Чтобы подключить реальную БД и админ-авторизацию, скопируйте .env.example в .env и укажите ключи проекта Supabase.'
  );
}

export const supabase: SupabaseClient | null = clientInstance;
