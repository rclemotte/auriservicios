import { Users, Megaphone, ListChecks, Wrench } from "lucide-react";

// Submódulos de Ajustes
export const SECCIONES_AJUSTES = [
  { slug: "usuarios", titulo: "Usuarios", desc: "Quién entra a la app y con qué permisos", Icon: Users, tabla: null as string | null, soloAdmin: true },
  { slug: "comunicacion", titulo: "Avisos a Comunicación", desc: "A quién se avisa de cada trabajo por WhatsApp", Icon: Megaphone, tabla: "contactos_aviso", soloAdmin: false },
  { slug: "control", titulo: "Ítems del control semanal", desc: "Qué se revisa en cada vehículo y máquina", Icon: ListChecks, tabla: "items_control", soloAdmin: false },
  { slug: "servicios", titulo: "Tipos de servicio", desc: "Los servicios que se pueden pedir", Icon: Wrench, tabla: "tipos_servicio", soloAdmin: false },
];
