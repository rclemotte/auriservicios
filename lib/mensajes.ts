// Textos que se envían por WhatsApp.
import { fechaLarga, hora, numOrden, type Equipo, type Orden, type Persona, type LineaOrden } from "./tipos";

type Ctx = {
  equipos: Map<number, Equipo>;
  personal: Map<number, Persona>;
  servicio?: string | null;
};

function equipoTxt(e?: Equipo) {
  return e ? `${e.tipo} ${e.identificador}` : "Sin equipo";
}

function lugar(o: Orden) {
  return [o.barrio, o.direccion].filter(Boolean).join(" – ");
}

function cuadrilla(lineas: LineaOrden[], c: Ctx) {
  return lineas
    .map((l) => `• ${equipoTxt(c.equipos.get(l.equipo_id ?? -1))}${l.personal_id ? " — " + (c.personal.get(l.personal_id)?.nombre ?? "") : ""}`)
    .join("\n");
}

export function mensajeChofer(o: Orden, linea: LineaOrden, lineas: LineaOrden[], c: Ctx): string {
  const p = linea.personal_id ? c.personal.get(linea.personal_id) : undefined;
  const e = linea.equipo_id ? c.equipos.get(linea.equipo_id) : undefined;
  const partes = [
    `*ORDEN DE TRABAJO Nº ${numOrden(o)}* — Servicios Generales, Luque`,
    ``,
    `Hola ${p?.nombre?.split(" ")[0] ?? ""}, tenés asignado este trabajo:`,
    `📅 ${fechaLarga(o.fecha)}${o.hora_desde ? `, de ${hora(o.hora_desde)} a ${hora(o.hora_hasta)}` : ""}`,
    `🚜 Tu equipo: ${equipoTxt(e)}`,
    c.servicio ? `🛠️ Servicio: ${c.servicio}` : null,
    lugar(o) ? `📍 Lugar: ${lugar(o)}` : null,
    o.ubicacion_url ? `🗺️ Ubicación: ${o.ubicacion_url}` : null,
    o.trabajos ? `\n*Trabajos a realizar:*\n${o.trabajos}` : null,
    o.materiales ? `📦 Materiales: ${o.materiales}` : null,
    o.referente ? `👷 Encargado en el lugar: ${o.referente}${o.referente_telefono ? " (" + o.referente_telefono + ")" : ""}` : null,
    lineas.length > 1 ? `\n*Cuadrilla:*\n${cuadrilla(lineas, c)}` : null,
    o.acompanantes ? `Acompañan: ${o.acompanantes}` : null,
    ``,
    `Por favor confirmá la recepción. ¡Gracias!`,
  ];
  return partes.filter((x) => x !== null).join("\n");
}

export function mensajeComunicacion(o: Orden, lineas: LineaOrden[], c: Ctx): string {
  const partes = [
    `*TRABAJO PROGRAMADO* — Servicios Generales, Luque`,
    `Orden Nº ${numOrden(o)}`,
    ``,
    `📅 ${fechaLarga(o.fecha)}${o.hora_desde ? `, desde las ${hora(o.hora_desde)}` : ""}`,
    c.servicio ? `🛠️ ${c.servicio}` : null,
    lugar(o) ? `📍 ${lugar(o)}` : null,
    o.ubicacion_url ? `🗺️ ${o.ubicacion_url}` : null,
    o.trabajos ? `\n${o.trabajos}` : null,
    lineas.length ? `\n*Equipos y personal:*\n${cuadrilla(lineas, c)}` : null,
    o.referente ? `👷 Encargado: ${o.referente}${o.referente_telefono ? " (" + o.referente_telefono + ")" : ""}` : null,
    ``,
    `📸 Pedimos cobertura con fotos y video del trabajo.`,
  ];
  return partes.filter((x) => x !== null).join("\n");
}

// Rutina del día para un chofer/operador: todas sus órdenes de la fecha.
export function mensajeRutina(
  persona: Persona,
  fecha: string,
  items: { orden: Orden; linea: LineaOrden; servicio?: string | null }[],
  c: Ctx
): string {
  const lineas = items.map(({ orden: o, linea, servicio }, i) => {
    const e = linea.equipo_id ? c.equipos.get(linea.equipo_id) : undefined;
    return [
      `*${i + 1}. ${servicio ?? o.trabajos?.split("\n")[0] ?? "Trabajo"}*`,
      `   🚜 ${equipoTxt(e)}${o.hora_desde ? ` · ${hora(o.hora_desde)}–${hora(o.hora_hasta)}` : ""}`,
      lugar(o) ? `   📍 ${lugar(o)}` : null,
      o.ubicacion_url ? `   🗺️ ${o.ubicacion_url}` : null,
      o.referente ? `   👷 ${o.referente}${o.referente_telefono ? " (" + o.referente_telefono + ")" : ""}` : null,
      o.materiales ? `   📦 ${o.materiales}` : null,
    ]
      .filter(Boolean)
      .join("\n");
  });
  return [
    `*Rutina del día — ${fechaLarga(fecha)}*`,
    `Servicios Generales, Luque`,
    ``,
    `Hola ${persona.nombre.split(" ")[0]}, este es tu trabajo de hoy:`,
    ``,
    lineas.join("\n\n"),
    ``,
    `Por favor confirmá la recepción. ¡Gracias!`,
  ].join("\n");
}

// Agenda completa del día (para el grupo de Comunicación o la jefatura).
export function mensajeAgenda(
  fecha: string,
  items: { orden: Orden; lineas: LineaOrden[]; servicio?: string | null }[],
  c: Ctx
): string {
  const bloques = items.map(({ orden: o, lineas, servicio }, i) =>
    [
      `*${o.orden_dia ?? i + 1}. ${servicio ?? "Trabajo"}*${lugar(o) ? " — " + lugar(o) : ""}`,
      cuadrilla(lineas, c),
      o.referente ? `👷 ${o.referente}` : null,
      o.materiales ? `📦 ${o.materiales}` : null,
    ]
      .filter(Boolean)
      .join("\n")
  );
  return [`*Agenda de trabajos — ${fechaLarga(fecha)}*`, `Servicios Generales, Luque`, ``, bloques.join("\n\n")].join("\n");
}
