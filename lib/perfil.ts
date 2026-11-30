export type MiPerfil = { nombre: string; rol: "admin" | "operador" | "consulta"; puedeEditar: boolean; esAdmin: boolean };

export async function miPerfil(supabase: any): Promise<MiPerfil | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p, error } = await supabase.from("perfiles").select("nombre, rol").eq("id", user.id).single();
  // Si no se puede leer el perfil (permisos de la base), queda en "solo consulta" y se registra el motivo.
  if (error) console.error("No se pudo leer el perfil:", error.message);
  const rol = (p?.rol ?? "consulta") as MiPerfil["rol"];
  return {
    nombre: p?.nombre || user.email?.split("@")[0] || "",
    rol,
    puedeEditar: rol === "admin" || rol === "operador",
    esAdmin: rol === "admin",
  };
}
