import { createClient } from "@supabase/supabase-js";

// Cliente ADMIN de Supabase. SOLO se usa en el servidor (rutas /api).
// La clave secreta NO lleva el prefijo NEXT_PUBLIC_, así nunca llega al navegador.
// En Vercel: SUPABASE_SECRET_KEY (clave "sb_secret_..." o la service_role antigua).
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Falta la variable SUPABASE_SECRET_KEY en el servidor.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
