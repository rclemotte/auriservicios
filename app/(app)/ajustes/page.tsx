"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SECCIONES_AJUSTES } from "@/lib/ajustes";
import { Cabecera } from "@/components/ui";

export default function AjustesPage() {
  const [cantidades, setCantidades] = useState<Record<string, number>>({});

  useEffect(() => {
    const sb = createClient();
    Promise.all(
      SECCIONES_AJUSTES.map(async (s) => {
        const { count } = await sb.from(s.tabla ?? "perfiles").select("id", { count: "exact", head: true });
        return [s.slug, count ?? 0] as const;
      })
    ).then((r) => setCantidades(Object.fromEntries(r)));
  }, []);

  return (
    <>
      <Cabecera titulo="Ajustes" subtitulo="Usuarios, avisos y catálogos" />
      <div className="grid gap-3 sm:grid-cols-2">
        {SECCIONES_AJUSTES.map(({ slug, titulo, desc, Icon }) => (
          <Link key={slug} href={`/ajustes/${slug}`} className="card flex items-center gap-4 p-5 transition active:scale-[0.98] lg:hover:shadow-flotante">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-marca-50 text-marca">
              <Icon size={26} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-lg font-bold leading-tight">{titulo}</div>
              <div className="text-sm text-tinta-suave">{desc}</div>
              {cantidades[slug] != null && <div className="mt-1 text-xs font-bold text-obra-dark">{cantidades[slug]} cargado{cantidades[slug] === 1 ? "" : "s"}</div>}
            </div>
            <ChevronRight className="shrink-0 text-tinta-tenue" />
          </Link>
        ))}
      </div>
    </>
  );
}
