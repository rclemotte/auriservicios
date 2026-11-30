# AuriServicios

_Gestión inteligente de servicios urbanos._

Web app (PWA) para el área de Servicios Generales y Limpieza: pedidos de la ciudadanía,
órdenes de trabajo, agenda diaria de cuadrillas, maquinarias y vehículos, choferes y
operadores, taller/gomería y control semanal. Envío por WhatsApp al chofer y a Comunicación.

Herramienta de uso interno del área. **No es un sistema oficial de la Municipalidad** y no usa
su escudo ni su logo: la identidad de AuriServicios (azul y oro, con el emblema de la flor de filigrana) está inspirada en la filigrana luqueña.

Stack: Next.js 14 (App Router) + React 18 + TypeScript + Tailwind 3 + Supabase (Auth + Postgres + RLS + Storage).
Mismo stack que Sibarys y RedSokappy. Hosting en Vercel (free tier).

## 1. Base de datos (Supabase)
1. Crear un proyecto en supabase.com (free tier).
2. **SQL Editor → New query**: pegar y correr `supabase/schema.sql` (se puede correr más de una vez).
3. (Opcional) correr `supabase/datos_ejemplo.sql`: carga los 3 volquetes del talonario y el personal de los cuadernos.

## 2. Usuarios
1. **Authentication → Users → Add user** (correo + contraseña, marcar "Auto confirm").
2. El usuario entra como "Solo consulta". Para el primer administrador, en SQL Editor:
   `update perfiles set rol = 'admin', nombre = 'Nombre Apellido' where id = (select id from auth.users where email = 'correo@...');`
3. Después, los usuarios se crean, bloquean y cambian de rol o contraseña desde **Ajustes → Usuarios** (solo administradores).
   Para eso Vercel necesita la variable `SUPABASE_SECRET_KEY` (Supabase → Project Settings → API Keys → Secret keys). Nunca con prefijo `NEXT_PUBLIC_`.

Roles: `admin` (todo), `operador` (carga y edita), `consulta` (solo ve).

## 3. Correr local (opcional)
```bash
cp .env.local.example .env.local   # completar URL y anon key de Supabase (Project Settings → API)
npm install
npm run dev
```

## 4. Publicar en Vercel
Importar el repo en vercel.com, cargar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, Deploy.
En el celular: abrir la URL → "Agregar a pantalla de inicio".

## Pantallas
| Ruta | Qué hace |
|---|---|
| `/agenda` | Cuadrillas del día (como el cuaderno), tilde de hecho, rutina por chofer por WhatsApp, equipos libres/en taller, compartir la agenda |
| `/solicitudes` | Pedidos: servicio, solicitante (ciudadano, comisión, concejal, director), barrio, ubicación confirmada, celular de quien pidió, fotos (comprimidas a ~300 KB en el celular), pedidos relacionados |
| `/ordenes` | Órdenes de trabajo con nº correlativo, varios equipos+chofer por orden, km/combustible/nº de talonario, pedidos enlazados, botones de WhatsApp, impresión con el formato del talonario |
| `/equipos` | Maquinarias (por nº) y vehículos (por chapa): ficha técnica, estado (operativo / en taller / descompuesto / en desuso), operador habitual, disponibilidad del día, historial |
| `/personal` | Choferes, operadores, cuadrilla y referentes con CI, WhatsApp y equipo habitual |
| `/taller` | Entradas a taller, service y gomería; deja el equipo "en taller" y lo vuelve a operativo al cerrar |
| `/controles` | Control semanal por vehículo con ítems configurables; avisa qué equipos no tienen control en la semana |
| `/ajustes` | Contactos de Comunicación, tipos de servicio, ítems del control, usuarios y roles |

## WhatsApp
Primera versión con enlaces `wa.me`: el botón abre WhatsApp con el mensaje ya armado y la persona solo toca "Enviar".
No requiere cuenta de WhatsApp Business ni costos. "Elegir chat o grupo" permite mandarlo a un grupo (ej. el de Comunicación).
Los números se normalizan a +595 (acepta `0981 123 456`). La app registra cuándo se envió cada orden.
Más adelante se puede pasar a envío automático con la API de WhatsApp Business.

## Estructura
- `supabase/schema.sql`: tablas, triggers (nº correlativo, estado del pedido según sus órdenes), RLS y bucket de archivos.
- `lib/tipos.ts`: tipos, etiquetas, fechas (America/Asuncion), formato Gs. y WhatsApp.
- `lib/mensajes.ts`: textos de WhatsApp (orden al chofer, Comunicación, rutina del día, agenda).
- `components/`: Shell (barra lateral + barra inferior), ui, OrdenForm, Adjuntos, BotonWhatsapp.
