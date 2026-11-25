// Tipos, etiquetas y utilidades compartidas.

export type Equipo = {
  id: number;
  clase: "vehiculo" | "maquina";
  tipo: string;
  identificador: string;
  marca_modelo: string | null;
  anio: number | null;
  rasp: string | null;
  chasis: string | null;
  motor: string | null;
  color: string | null;
  combustible: string | null;
  capacidad: string | null;
  vto_habilitacion: string | null;
  vto_seguro: string | null;
  estado: EstadoEquipo;
  km_actual: number | null;
  consumo_100km: number | null;
  observaciones: string | null;
};

export type Persona = {
  id: number;
  nombre: string;
  ci: string | null;
  whatsapp: string | null;
  funcion: "chofer" | "operador" | "cuadrilla" | "referente";
  equipo_habitual_id: number | null;
  activo: boolean;
  observaciones: string | null;
};

export type TipoServicio = { id: number; nombre: string; equipo_sugerido: string | null; activo: boolean };

export type Solicitud = {
  id: number;
  fecha_hora: string;
  tipo_servicio_id: number | null;
  descripcion: string | null;
  solicitante_tipo: string;
  solicitante_nombre: string | null;
  barrio: string | null;
  direccion: string | null;
  ubicacion_url: string | null;
  ubicacion_confirmada: boolean;
  contacto_nombre: string | null;
  contacto_telefono: string | null;
  relacionada_id: number | null;
  prioridad: string;
  estado: EstadoSolicitud;
  observaciones: string | null;
};

export type Orden = {
  id: number;
  numero: number;
  serie: number;
  tipo: "ordinario" | "extraordinario";
  tipo_servicio_id: number | null;
  fecha: string;
  fecha_hasta: string | null;
  hora_desde: string | null;
  hora_hasta: string | null;
  area_asignada: string;
  barrio: string | null;
  direccion: string | null;
  ubicacion_url: string | null;
  referente: string | null;
  referente_telefono: string | null;
  trabajos: string | null;
  materiales: string | null;
  acompanantes: string | null;
  estado: EstadoOrden;
  orden_dia: number | null;
  enviado_chofer_en: string | null;
  enviado_comunicacion_en: string | null;
  observaciones_cierre: string | null;
};

export type LineaOrden = {
  id?: number;
  orden_id?: number;
  equipo_id: number | null;
  personal_id: number | null;
  nro_talonario: string | null;
  km_salida: number | null;
  km_vuelta: number | null;
  combustible_lts: number | null;
  combustible_gs: number | null;
  enviado_en?: string | null;
  posicion: number;
};

export type EstadoEquipo = "operativo" | "en_taller" | "fuera_de_servicio" | "baja";
export type EstadoSolicitud = "pendiente" | "programada" | "realizada" | "cancelada";
export type EstadoOrden = "programada" | "en_curso" | "realizada" | "cancelada";

export const ESTADO_EQUIPO: Record<EstadoEquipo, { label: string; cls: string }> = {
  operativo: { label: "Operativo", cls: "bg-marca-50 text-marca" },
  en_taller: { label: "En taller", cls: "bg-obra-50 text-obra-dark" },
  fuera_de_servicio: { label: "Descompuesto", cls: "bg-red-50 text-red-700" },
  baja: { label: "En desuso", cls: "bg-gray-100 text-gray-500" },
};

export const ESTADO_SOLICITUD: Record<EstadoSolicitud, { label: string; cls: string }> = {
  pendiente: { label: "Pendiente", cls: "bg-obra-50 text-obra-dark" },
  programada: { label: "Programada", cls: "bg-blue-50 text-blue-700" },
  realizada: { label: "Realizada", cls: "bg-marca-50 text-marca" },
  cancelada: { label: "Cancelada", cls: "bg-gray-100 text-gray-500" },
};

export const ESTADO_ORDEN: Record<EstadoOrden, { label: string; cls: string }> = {
  programada: { label: "Programada", cls: "bg-blue-50 text-blue-700" },
  en_curso: { label: "En curso", cls: "bg-obra-50 text-obra-dark" },
  realizada: { label: "Realizada", cls: "bg-marca-50 text-marca" },
  cancelada: { label: "Cancelada", cls: "bg-gray-100 text-gray-500" },
};

export const SOLICITANTES: Record<string, string> = {
  ciudadano: "Ciudadano/a",
  comision_vecinal: "Comisión vecinal",
  concejal: "Concejal",
  director: "Director/a",
  intendencia: "Intendencia",
  otro: "Otro",
};

export const PRIORIDADES: Record<string, { label: string; cls: string }> = {
  baja: { label: "Baja", cls: "bg-gray-100 text-gray-500" },
  normal: { label: "Normal", cls: "bg-gray-100 text-tinta-suave" },
  alta: { label: "Alta", cls: "bg-obra-50 text-obra-dark" },
  urgente: { label: "Urgente", cls: "bg-red-50 text-red-700" },
};

export const FUNCIONES: Record<string, string> = {
  chofer: "Chofer",
  operador: "Operador",
  cuadrilla: "Cuadrilla",
  referente: "Referente / encargado",
};

export const TIPOS_EQUIPO = [
  "Volquete",
  "Tumba",
  "Camioneta",
  "Camión",
  "Motoniveladora",
  "Retroexcavadora",
  "Pala cargadora",
  "Polita (minicargadora)",
  "Rodillo compactador",
  "Desmalezadora",
  "Tractor",
];

// ---------- Fechas ----------
const TZ = "America/Asuncion";

export function hoyISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export function sumarDias(iso: string, dias: number): string {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function fechaLarga(iso: string): string {
  const d = new Date(iso + "T12:00:00Z");
  const s = d.toLocaleDateString("es-PY", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function fechaCorta(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso.length <= 10 ? iso + "T12:00:00Z" : iso);
  return d.toLocaleDateString("es-PY", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: iso.length <= 10 ? "UTC" : TZ });
}

export function fechaHora(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("es-PY", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: TZ });
}

export function hora(h: string | null | undefined): string {
  return h ? h.slice(0, 5) : "";
}

export function gs(n: number | null | undefined): string {
  return n == null ? "" : "Gs. " + Number(n).toLocaleString("es-PY");
}

export function numOrden(o: { numero: number; serie?: number }): string {
  return String(o.numero).padStart(5, "0");
}

// ---------- WhatsApp ----------
// Convierte "0991 509 972" o "991509972" en "595991509972".
export function normalizarWhatsapp(tel: string | null | undefined): string | null {
  if (!tel) return null;
  let d = tel.replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("595")) return d;
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 9) return "595" + d;
  return d.length >= 8 ? d : null;
}

// Sin número abre WhatsApp para elegir el chat o grupo.
export function enlaceWhatsapp(tel: string | null | undefined, texto: string): string {
  const n = normalizarWhatsapp(tel);
  return `https://wa.me/${n ?? ""}?text=${encodeURIComponent(texto)}`;
}

export function limpiarVacios<T extends Record<string, any>>(o: T): T {
  const r: any = {};
  for (const [k, v] of Object.entries(o)) r[k] = v === "" ? null : v;
  return r;
}
