import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function stripSurroundingQuotes(value: string): string {
  return value.trim().replace(/^["']+|["']+$/g, '').trim();
}

function normalizeSupabaseUrl(value: string): string {
  const cleaned = stripSurroundingQuotes(value);
  if (!cleaned || cleaned.includes('your-project-id')) return '';
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '';
const rawSupabaseKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  '';

const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);
const supabaseAnonKey = stripSurroundingQuotes(rawSupabaseKey);

function isValidConfiguredKey(value: string): boolean {
  return Boolean(value && !value.includes('your-supabase-anon'));
}

export const isSupabaseConfigured: boolean =
  Boolean(supabaseUrl) && isValidConfiguredKey(supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
