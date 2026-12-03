import { createClient } from '@supabase/supabase-js';

// O client precisa da URL base do projeto, sem o sufixo /rest/v1/.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Configuração do Supabase ausente. Confira VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'funilaria-pro-auth',
  },
});