import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROLES = ["admin", "operador", "consulta"];

// Solo un administrador logueado puede usar estas rutas.
async function soloAdmin() {
  const sb = createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "No autenticado." }, { status: 401 }) };
  const { data: p } = await sb.from("perfiles").select("rol").eq("id", user.id).single();
  if (p?.rol !== "admin") return { error: NextResponse.json({ error: "Solo un administrador puede gestionar usuarios." }, { status: 403 }) };
  return { user };
}

function adminOError() {
  try {
    return { admin: createAdminClient() };
  } catch (e: any) {
    return { error: NextResponse.json({ error: e.message }, { status: 500 }) };
  }
}

// GET /api/usuarios -> lista de usuarios con correo, nombre y rol
export async function GET() {
  const a = await soloAdmin();
  if (a.error) return a.error;
  const c = adminOError();
  if (c.error) return c.error;
  const { data, error } = await c.admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data: perfiles } = await c.admin.from("perfiles").select("id, nombre, rol");
  const m = new Map((perfiles ?? []).map((p: any) => [p.id, p]));
  const usuarios = data.users
    .map((u) => ({
      id: u.id,
      email: u.email,
      nombre: (m.get(u.id) as any)?.nombre ?? "",
      rol: (m.get(u.id) as any)?.rol ?? "consulta",
      ultimo_ingreso: u.last_sign_in_at ?? null,
      bloqueado: !!(u as any).banned_until && new Date((u as any).banned_until) > new Date(),
    }))
    .sort((x, y) => x.nombre.localeCompare(y.nombre));
  return NextResponse.json({ usuarios });
}

// POST /api/usuarios -> crea un usuario. Body: { nombre, email, password, rol }
export async function POST(req: Request) {
  const a = await soloAdmin();
  if (a.error) return a.error;
  const b = await req.json().catch(() => null);
  const nombre = String(b?.nombre ?? "").trim();
  const email = String(b?.email ?? "").trim().toLowerCase();
  const password = String(b?.password ?? "");
  const rol = String(b?.rol ?? "operador");
  if (!nombre) return NextResponse.json({ error: "Poné el nombre." }, { status: 400 });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "El correo no es válido." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "La contraseña debe tener al menos 8 caracteres." }, { status: 400 });
  if (!ROLES.includes(rol)) return NextResponse.json({ error: "Rol inválido." }, { status: 400 });
  const c = adminOError();
  if (c.error) return c.error;

  const { data, error } = await c.admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    const msg = /already|registered|exists/i.test(error.message) ? "Ya existe un usuario con ese correo." : error.message;
    return NextResponse.json({ error: msg }, { status: 400 });
  }
  // El perfil lo crea el trigger de la base; acá se completa nombre y rol.
  const { error: e2 } = await c.admin.from("perfiles").upsert({ id: data.user.id, nombre, rol });
  if (e2) return NextResponse.json({ error: "Usuario creado, pero no se pudo guardar el rol: " + e2.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.user.id });
}

// PATCH /api/usuarios -> cambia contraseña o bloquea/desbloquea. Body: { id, password?, bloquear? }
export async function PATCH(req: Request) {
  const a = await soloAdmin();
  if (a.error) return a.error;
  const b = await req.json().catch(() => null);
  const id = String(b?.id ?? "");
  if (!id) return NextResponse.json({ error: "Falta el usuario." }, { status: 400 });
  if (id === a.user!.id && b?.bloquear) return NextResponse.json({ error: "No podés bloquear tu propio usuario." }, { status: 400 });
  const cambios: any = {};
  if (b?.password != null) {
    if (String(b.password).length < 8) return NextResponse.json({ error: "La contraseña debe tener al menos 8 caracteres." }, { status: 400 });
    cambios.password = String(b.password);
  }
  if (b?.bloquear != null) cambios.ban_duration = b.bloquear ? "876000h" : "none";
  const c = adminOError();
  if (c.error) return c.error;
  const { error } = await c.admin.auth.admin.updateUserById(id, cambios);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
