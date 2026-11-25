import Shell from "@/components/Shell";
import { createClient } from "@/lib/supabase/server";
import { miPerfil } from "@/lib/perfil";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const p = await miPerfil(createClient());
  return <Shell perfil={p ?? { nombre: "", rol: "consulta", puedeEditar: false, esAdmin: false }}>{children}</Shell>;
}
