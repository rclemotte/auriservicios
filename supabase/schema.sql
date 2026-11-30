-- =====================================================================
-- Servicios Generales y Limpieza · Municipalidad de Luque
-- Esquema de base de datos (Supabase / Postgres)
-- Ejecutar completo en Supabase -> SQL Editor -> New query -> Run.
-- =====================================================================

-- ---------- Usuarios de la app ----------
-- Cada usuario de Supabase Auth tiene un perfil con su nombre y rol.
create table if not exists perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null default '',
  rol text not null default 'consulta' check (rol in ('admin', 'operador', 'consulta')),
  creado_en timestamptz not null default now()
);

-- Crea el perfil automáticamente cuando se agrega un usuario en Authentication.
create or replace function crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, nombre) values (new.id, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function crear_perfil();

-- ---------- Catálogos ----------
create table if not exists tipos_servicio (
  id serial primary key,
  nombre text not null unique,
  equipo_sugerido text,           -- ej. "Motoniveladora", "Volquete + Pala"
  activo boolean not null default true
);

insert into tipos_servicio (nombre, equipo_sugerido) values
  ('Nivelación de calle (motoniveladora)', 'Motoniveladora'),
  ('Entubado', 'Volquete + Retro/Pala'),
  ('Retiro de arena', 'Volquete + Pala'),
  ('Retiro de poda / tala', 'Volquete + Pala'),
  ('Retiro de basura', 'Volquete / Tumba'),
  ('Desmalezado', 'Desmalezadora'),
  ('Limpieza de espacios públicos', 'Cuadrilla'),
  ('Limpieza de canaletas', 'Cuadrilla + Volquete'),
  ('Otro', null)
on conflict (nombre) do nothing;

-- Personas de Comunicación (u otras áreas) a las que se avisa de cada trabajo.
create table if not exists contactos_aviso (
  id serial primary key,
  nombre text not null,
  area text not null default 'Comunicación',
  whatsapp text not null,
  activo boolean not null default true
);

-- ---------- Personal: choferes, operadores, cuadrilla, referentes ----------
create table if not exists personal (
  id serial primary key,
  nombre text not null,
  ci text,
  whatsapp text,
  funcion text not null default 'chofer'
    check (funcion in ('chofer', 'operador', 'cuadrilla', 'referente')),
  equipo_habitual_id int,          -- FK agregada más abajo
  activo boolean not null default true,
  observaciones text,
  creado_en timestamptz not null default now()
);

-- ---------- Equipos: vehículos (por chapa) y máquinas (por número) ----------
create table if not exists equipos (
  id serial primary key,
  clase text not null default 'vehiculo' check (clase in ('vehiculo', 'maquina')),
  tipo text not null,              -- Volquete, Tumba, Pala, Polita, Retro, Motoniveladora, Desmalezadora…
  identificador text not null unique, -- chapa (vehículos) o nº de máquina
  marca_modelo text,
  anio int,
  rasp text,                       -- Nº R.A.S.P.
  chasis text,
  motor text,
  color text,
  combustible text default 'diésel',
  capacidad text,                  -- ej. "6 m³", "12 t"
  vto_habilitacion date,
  vto_seguro date,
  estado text not null default 'operativo'
    check (estado in ('operativo', 'en_taller', 'fuera_de_servicio', 'baja')),
  km_actual int,                   -- último km/horómetro conocido
  consumo_100km numeric,           -- litros cada 100 km (o por hora en máquinas)
  observaciones text,
  creado_en timestamptz not null default now()
);

do $$ begin
  alter table personal add constraint personal_equipo_habitual_fk
    foreign key (equipo_habitual_id) references equipos(id) on delete set null;
exception when duplicate_object then null; end $$;

-- ---------- Solicitudes / pedidos ----------
create table if not exists solicitudes (
  id serial primary key,
  fecha_hora timestamptz not null default now(),
  tipo_servicio_id int references tipos_servicio(id),
  descripcion text,
  solicitante_tipo text not null default 'ciudadano'
    check (solicitante_tipo in ('ciudadano', 'comision_vecinal', 'concejal', 'director', 'intendencia', 'otro')),
  solicitante_nombre text,
  barrio text,
  direccion text,                  -- calle, referencia
  ubicacion_url text,              -- link de Google Maps o ubicación de WhatsApp
  ubicacion_confirmada boolean not null default false,
  contacto_nombre text,
  contacto_telefono text,          -- celular de quien pidió
  relacionada_id int references solicitudes(id) on delete set null, -- otro pedido del mismo trabajo/lugar
  prioridad text not null default 'normal' check (prioridad in ('baja', 'normal', 'alta', 'urgente')),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'programada', 'realizada', 'cancelada')),
  observaciones text,
  creado_por uuid references auth.users(id) default auth.uid(),
  creado_en timestamptz not null default now()
);

-- ---------- Órdenes de trabajo ----------
-- Una orden = un trabajo del día (una "cuadrilla" del cuaderno).
-- Puede llevar varios equipos, cada uno con su chofer/operador (orden_equipos).
create table if not exists ordenes (
  id serial primary key,
  numero int not null unique,      -- correlativo de la app
  serie int not null default extract(year from now())::int,
  tipo text not null default 'ordinario' check (tipo in ('ordinario', 'extraordinario')),
  tipo_servicio_id int references tipos_servicio(id),
  fecha date not null default current_date,      -- día de la misión
  fecha_hasta date,
  hora_desde time default '06:00',
  hora_hasta time default '13:00',
  area_asignada text not null default 'Servicios Generales',
  barrio text,                     -- destino
  direccion text,
  ubicacion_url text,
  referente text,                  -- encargado en el lugar, ej. "Cristian Aveiro (obras)"
  referente_telefono text,
  trabajos text,                   -- trabajos a realizar
  materiales text,                 -- ej. "4 tubos"
  acompanantes text,               -- funcionarios que acompañan / cuadrilla
  estado text not null default 'programada'
    check (estado in ('programada', 'en_curso', 'realizada', 'cancelada')),
  orden_dia int,                   -- número dentro de la agenda del día (1, 2, 3…)
  enviado_chofer_en timestamptz,
  enviado_comunicacion_en timestamptz,
  observaciones_cierre text,
  creado_por uuid references auth.users(id) default auth.uid(),
  creado_en timestamptz not null default now()
);

create table if not exists orden_equipos (
  id serial primary key,
  orden_id int not null references ordenes(id) on delete cascade,
  equipo_id int references equipos(id),
  personal_id int references personal(id),    -- chofer / operador asignado
  nro_talonario text,              -- nº de la orden en papel (si se sigue usando el talonario)
  km_salida int,
  km_vuelta int,
  combustible_lts numeric,
  combustible_gs numeric,
  enviado_en timestamptz,          -- cuándo se le mandó por WhatsApp a este chofer
  posicion int not null default 1
);

-- Pedidos enlazados a cada orden (una salida puede atender varios pedidos).
create table if not exists orden_solicitudes (
  orden_id int not null references ordenes(id) on delete cascade,
  solicitud_id int not null references solicitudes(id) on delete cascade,
  primary key (orden_id, solicitud_id)
);

-- Fotos de pedidos y trabajos (archivos en Storage, bucket "adjuntos").
-- Solo fotos: se comprimen en el celular a ~300 KB antes de subir.
create table if not exists adjuntos (
  id serial primary key,
  solicitud_id int references solicitudes(id) on delete cascade,
  orden_id int references ordenes(id) on delete cascade,
  ruta text not null,              -- ruta dentro del bucket
  tipo text not null default 'foto' check (tipo in ('foto')),
  momento text not null default 'antes' check (momento in ('pedido', 'antes', 'despues')),
  creado_en timestamptz not null default now()
);

-- ---------- Taller, mantenimiento y gomería ----------
create table if not exists mantenimientos (
  id serial primary key,
  equipo_id int not null references equipos(id) on delete cascade,
  tipo text not null default 'taller' check (tipo in ('taller', 'gomeria', 'service', 'otro')),
  fecha_entrada date not null default current_date,
  fecha_salida date,
  descripcion text not null,
  proveedor text,                  -- taller / gomería
  costo_gs numeric,
  km int,
  estado text not null default 'abierto' check (estado in ('abierto', 'cerrado')),
  creado_en timestamptz not null default now()
);

-- ---------- Control semanal de ítems por vehículo (parametrizable) ----------
create table if not exists items_control (
  id serial primary key,
  nombre text not null,
  aplica_a text not null default 'todos' check (aplica_a in ('todos', 'vehiculo', 'maquina')),
  posicion int not null default 100,
  activo boolean not null default true
);

insert into items_control (nombre, aplica_a, posicion)
select v.nombre, v.aplica_a, v.posicion from (values
  ('Nivel de aceite de motor', 'todos', 1),
  ('Nivel de agua / refrigerante', 'todos', 2),
  ('Líquido de frenos', 'vehiculo', 3),
  ('Aceite hidráulico', 'maquina', 4),
  ('Estado de cubiertas y presión', 'todos', 5),
  ('Luces y balizas', 'vehiculo', 6),
  ('Engrase', 'maquina', 7),
  ('Pérdidas de aceite o combustible', 'todos', 8),
  ('Matafuego y baliza triangular', 'vehiculo', 9),
  ('Documentos (habilitación, seguro)', 'vehiculo', 10),
  ('Limpieza general', 'todos', 11)
) as v(nombre, aplica_a, posicion)
where not exists (select 1 from items_control);

create table if not exists controles (
  id serial primary key,
  equipo_id int not null references equipos(id) on delete cascade,
  fecha date not null default current_date,
  responsable text,
  km int,
  observaciones text,
  creado_en timestamptz not null default now()
);

create table if not exists control_respuestas (
  control_id int not null references controles(id) on delete cascade,
  item_id int not null references items_control(id) on delete cascade,
  resultado text not null check (resultado in ('ok', 'observado', 'mal')),
  nota text,
  primary key (control_id, item_id)
);

create index if not exists ordenes_fecha_idx on ordenes (fecha);
create index if not exists orden_equipos_orden_idx on orden_equipos (orden_id);
create index if not exists orden_equipos_equipo_idx on orden_equipos (equipo_id);
create index if not exists orden_equipos_personal_idx on orden_equipos (personal_id);
create index if not exists solicitudes_estado_idx on solicitudes (estado);

-- Número correlativo automático para cada orden.
create or replace function asignar_numero_orden() returns trigger
language plpgsql as $$
begin
  if new.numero is null then
    select coalesce(max(numero), 0) + 1 into new.numero from ordenes;
  end if;
  return new;
end $$;

drop trigger if exists ordenes_numero on ordenes;
create trigger ordenes_numero before insert on ordenes
  for each row execute function asignar_numero_orden();

-- Mantiene el estado de cada solicitud al día según sus órdenes enlazadas.
create or replace function recalcular_solicitud(sid int) returns void
language sql as $$
  update solicitudes s set estado = case
      when exists (select 1 from orden_solicitudes os join ordenes o on o.id = os.orden_id
                   where os.solicitud_id = sid and o.estado = 'realizada') then 'realizada'
      when exists (select 1 from orden_solicitudes os join ordenes o on o.id = os.orden_id
                   where os.solicitud_id = sid and o.estado in ('programada', 'en_curso')) then 'programada'
      when s.estado = 'cancelada' then 'cancelada'
      else 'pendiente'
    end
  where s.id = sid;
$$;

create or replace function sync_desde_enlace() returns trigger
language plpgsql as $$
begin
  perform recalcular_solicitud(coalesce(new.solicitud_id, old.solicitud_id));
  return null;
end $$;

drop trigger if exists orden_solicitudes_sync on orden_solicitudes;
create trigger orden_solicitudes_sync after insert or delete on orden_solicitudes
  for each row execute function sync_desde_enlace();

create or replace function sync_desde_orden() returns trigger
language plpgsql as $$
declare sid int;
begin
  for sid in select solicitud_id from orden_solicitudes where orden_id = new.id loop
    perform recalcular_solicitud(sid);
  end loop;
  return null;
end $$;

drop trigger if exists ordenes_sync_solicitud on ordenes;
create trigger ordenes_sync_solicitud after update of estado on ordenes
  for each row execute function sync_desde_orden();

-- ---------- Permisos de la API ----------
-- Los proyectos nuevos de Supabase ya no dan acceso automático a las tablas
-- creadas por SQL: hay que otorgarlo explícitamente. El acceso real lo filtra RLS.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;

-- ---------- Seguridad (RLS) ----------
-- Cualquier usuario logueado ve todo. "consulta" solo lee; "operador" y "admin" cargan.
create or replace function puede_editar() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol in ('admin', 'operador'));
$$;

create or replace function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol = 'admin');
$$;

do $$
declare t text;
begin
  foreach t in array array['tipos_servicio', 'contactos_aviso', 'personal', 'equipos', 'solicitudes', 'ordenes',
    'orden_equipos', 'orden_solicitudes', 'adjuntos', 'mantenimientos', 'items_control', 'controles', 'control_respuestas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists leer on %I', t);
    execute format('drop policy if exists editar on %I', t);
    execute format('create policy leer on %I for select to authenticated using (true)', t);
    execute format('create policy editar on %I for all to authenticated using (puede_editar()) with check (puede_editar())', t);
  end loop;
end $$;

alter table perfiles enable row level security;
drop policy if exists leer on perfiles;
drop policy if exists editar on perfiles;
create policy leer on perfiles for select to authenticated using (true);
create policy editar on perfiles for update to authenticated using (es_admin() or id = auth.uid()) with check (es_admin() or id = auth.uid());

-- Solo un admin puede cambiar el rol de un usuario.
create or replace function proteger_rol() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.rol is distinct from old.rol and auth.uid() is not null and not es_admin() then
    raise exception 'Solo un administrador puede cambiar roles';
  end if;
  return new;
end $$;

drop trigger if exists perfiles_proteger_rol on perfiles;
create trigger perfiles_proteger_rol before update on perfiles
  for each row execute function proteger_rol();

-- ---------- Archivos (fotos) ----------
-- Bucket privado "adjuntos" en Supabase Storage: solo imágenes, máximo 1 MB por archivo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('adjuntos', 'adjuntos', false, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists adjuntos_leer on storage.objects;
drop policy if exists adjuntos_subir on storage.objects;
drop policy if exists adjuntos_borrar on storage.objects;
create policy adjuntos_leer on storage.objects for select to authenticated using (bucket_id = 'adjuntos');
create policy adjuntos_subir on storage.objects for insert to authenticated with check (bucket_id = 'adjuntos' and puede_editar());
create policy adjuntos_borrar on storage.objects for delete to authenticated using (bucket_id = 'adjuntos' and puede_editar());
