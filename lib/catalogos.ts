"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Equipo, Persona, TipoServicio } from "./tipos";

// Carga equipos, personal y tipos de servicio (se usan en casi todas las pantallas).
export function useCatalogos() {
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [personal, setPersonal] = useState<Persona[]>([]);
  const [tipos, setTipos] = useState<TipoServicio[]>([]);
  const [listo, setListo] = useState(false);

  const cargar = useCallback(async () => {
    const sb = createClient();
    const [e, p, t] = await Promise.all([
      sb.from("equipos").select("*").order("tipo").order("identificador"),
      sb.from("personal").select("*").order("nombre"),
      sb.from("tipos_servicio").select("*").order("id"),
    ]);
    setEquipos((e.data as Equipo[]) ?? []);
    setPersonal((p.data as Persona[]) ?? []);
    setTipos((t.data as TipoServicio[]) ?? []);
    setListo(true);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return {
    equipos,
    personal,
    tipos,
    listo,
    recargar: cargar,
    mapaEquipos: new Map(equipos.map((e) => [e.id, e])),
    mapaPersonal: new Map(personal.map((p) => [p.id, p])),
    mapaTipos: new Map(tipos.map((t) => [t.id, t])),
  };
}
