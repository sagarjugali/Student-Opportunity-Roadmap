import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function stripQuotesAndWhitespace(value: string | undefined): string {
  if (!value) return '';
  return value.trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function normalizeSupabaseUrl(raw: string): { url: string; warning: string | null } {
  if (!raw) return { url: '', warning: null };

  // Detect placeholder values
  if (raw.includes('your-project-id')) {
    return { url: '', warning: null };
  }

  // Case 1: User pasted a Supabase Dashboard URL like https://supabase.com/dashboard/project/<ref>/...
  const dashboardMatch = raw.match(
    /^https?:\/\/(?:app\.)?supabase\.com\/(?:dashboard\/)?project\/([a-z0-9]{10,})/i
  );
  if (dashboardMatch) {
    return {
      url: `https://${dashboardMatch[1].toLowerCase()}.supabase.co`,
      warning: null,
    };
  }

  // Case 2: Standard URL — ensure we use only the bare origin (strip /rest/v1, /auth/v1, trailing paths, etc.)
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        url: '',
        warning:
          'VITE_SUPABASE_URL must be your HTTPS Project URL (https://<project-ref>.supabase.co), not a database connection string.',
      };
    }

    // Reject bare supabase.com website URL without a project reference
    if (
      (parsed.hostname === 'supabase.com' || parsed.hostname === 'app.supabase.com') &&
      !dashboardMatch
    ) {
      return {
        url: '',
        warning:
          'VITE_SUPABASE_URL should be your Project URL from Supabase Settings → API (https://<project-ref>.supabase.co), not supabase.com.',
      };
    }

    // Strip any extra path segments like /rest/v1 or /auth/v1 that cause "Invalid path specified in request URL"
    return { url: parsed.origin, warning: null };
  } catch {
    return {
      url: '',
      warning:
        'VITE_SUPABASE_URL is not a valid URL. Use https://<project-ref>.supabase.co from Supabase Settings → API.',
    };
  }
}

const rawUrl = stripQuotesAndWhitespace(import.meta.env.VITE_SUPABASE_URL as string | undefined);
const rawAnonKey = stripQuotesAndWhitespace(
  import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
);

const normalized = normalizeSupabaseUrl(rawUrl);
const hasValidKey =
  Boolean(rawAnonKey) && !rawAnonKey.includes('your-public-anon-key');

export const supabaseConfigWarning = normalized.warning;
export const isSupabaseConfigured = Boolean(normalized.url) && hasValidKey;

let client: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  client = createClient(normalized.url, rawAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export const supabase = client;
