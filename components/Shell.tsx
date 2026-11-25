"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext } from "react";
import {
  CalendarDays, Inbox, ClipboardList, Truck, Users, Wrench, ListChecks, Settings, LogOut, LayoutGrid,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { MiPerfil } from "@/lib/perfil";

type Item = { href: string; label: string; Icon: any; desc?: string };

const PRINCIPALES: Item[] = [
  { href: "/agenda", label: "Agenda", Icon: CalendarDays },
  { href: "/solicitudes", label: "Pedidos", Icon: Inbox },
  { href: "/ordenes", label: "Órdenes", Icon: ClipboardList },
  { href: "/equipos", label: "Equipos", Icon: Truck },
];

export const EXTRA: Item[] = [
  { href: "/personal", label: "Personal", Icon: Users, desc: "Choferes, operadores y cuadrilla" },
  { href: "/taller", label: "Taller y gomería", Icon: Wrench, desc: "Mantenimiento y reparaciones" },
  { href: "/controles", label: "Control semanal", Icon: ListChecks, desc: "Revisión de ítems por vehículo" },
  { href: "/ajustes", label: "Ajustes", Icon: Settings, desc: "Servicios, Comunicación, ítems de control" },
];

const PerfilCtx = createContext<MiPerfil>({ nombre: "", rol: "consulta", puedeEditar: false, esAdmin: false });
export const usePerfil = () => useContext(PerfilCtx);

function activo(path: string, href: string) {
  return path === href || path.startsWith(href + "/");
}

export function Logo({ claro = false }: { claro?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/icon.svg" alt="" className="h-10 w-10" />
      <div className={claro ? "text-white" : "text-tinta"}>
        <div className="font-display text-[1.35rem] font-extrabold leading-none">AuriServicios</div>
        <div className={`text-xs font-bold ${claro ? "text-white/70" : "text-tinta-suave"}`}>Gestión inteligente de servicios urbanos</div>
      </div>
    </div>
  );
}

export async function salir(router: ReturnType<typeof useRouter>) {
  await createClient().auth.signOut();
  router.push("/login");
  router.refresh();
}

const ROLES = { admin: "Administrador", operador: "Operador", consulta: "Solo consulta" };

export default function Shell({ children, perfil }: { children: React.ReactNode; perfil: MiPerfil }) {
  const path = usePathname();
  const router = useRouter();
  const masActivo = path === "/mas" || EXTRA.some((e) => activo(path, e.href));

  return (
    <PerfilCtx.Provider value={perfil}>
      <div className="min-h-screen lg:flex">
        <aside className="no-print sticky top-0 hidden h-screen w-72 shrink-0 flex-col overflow-hidden bg-tinta px-4 py-6 text-white lg:flex">
          <div className="px-2">
            <Logo claro />
          </div>
          <nav className="mt-8 flex-1 space-y-1">
            {[...PRINCIPALES, ...EXTRA].map(({ href, label, Icon }) => {
              const on = activo(path, href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[15px] font-bold transition ${
                    on ? "bg-sol text-tinta shadow-[0_8px_20px_-8px_rgba(201,152,45,0.7)]" : "text-white/70 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={20} strokeWidth={2.4} />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="rounded-3xl bg-white/5 p-4">
            <div className="truncate font-display text-lg font-bold">{perfil.nombre}</div>
            <div className="text-xs font-semibold text-white/60">{ROLES[perfil.rol]}</div>
            <button onClick={() => salir(router)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-white/80 hover:text-white">
              <LogOut size={16} /> Cerrar sesión
            </button>
          </div>
        </aside>

        <main className="pb-nav min-w-0 flex-1 px-4 pt-4 lg:px-8 lg:pb-10 lg:pt-8">
          <div className="mx-auto w-full max-w-2xl lg:max-w-6xl">{children}</div>
        </main>

        <nav className="no-print fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-30 flex rounded-[1.75rem] bg-white/95 p-1.5 shadow-flotante backdrop-blur lg:hidden">
          {[...PRINCIPALES, { href: "/mas", label: "Más", Icon: LayoutGrid }].map(({ href, label, Icon }) => {
            const on = href === "/mas" ? masActivo : activo(path, href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-1 flex-col items-center gap-0.5 rounded-[1.35rem] py-2 text-[10.5px] font-extrabold transition ${
                  on ? "bg-sol text-tinta" : "text-tinta-suave active:bg-marca-50"
                }`}
              >
                <Icon size={21} strokeWidth={2.4} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </PerfilCtx.Provider>
  );
}
