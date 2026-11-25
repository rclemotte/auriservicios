-- Datos de ejemplo tomados del talonario y los cuadernos actuales (opcional).
-- Ejecutar después de schema.sql. Se pueden corregir luego desde la app.

insert into equipos (clase, tipo, identificador, marca_modelo, rasp) values
  ('vehiculo', 'Volquete', 'AANK 140', 'Sinotruk', 'L-0002801'),
  ('vehiculo', 'Volquete', 'AANK 141', 'Sinotruk', 'L-0002803'),
  ('vehiculo', 'Volquete', 'AAUX 053', 'Sinotruk', 'L-0002800'),
  ('maquina', 'Motoniveladora', 'M-01', null, null),
  ('maquina', 'Retroexcavadora', 'M-02', null, null),
  ('maquina', 'Pala cargadora', 'M-03', null, null),
  ('maquina', 'Polita (minicargadora)', 'M-04', null, null),
  ('vehiculo', 'Tumba', 'T-01', null, null),
  ('maquina', 'Desmalezadora', 'D-01', null, null)
on conflict (identificador) do nothing;

insert into personal (nombre, ci, funcion, equipo_habitual_id) values
  ('Oscar Peralta', '2.034.513', 'chofer', (select id from equipos where identificador = 'AANK 141')),
  ('Bernardo Velázquez', '5.745.160', 'chofer', (select id from equipos where identificador = 'AANK 140')),
  ('Jorge Caballero', '2.820.624', 'chofer', (select id from equipos where identificador = 'AAUX 053')),
  ('Santiago Samaniego', '4.700.701', 'operador', (select id from equipos where identificador = 'D-01')),
  ('Aldo', null, 'operador', (select id from equipos where identificador = 'M-01')),
  ('Lisandro', null, 'operador', (select id from equipos where identificador = 'M-02')),
  ('Meza', null, 'operador', (select id from equipos where identificador = 'M-04')),
  ('Hugo Núñez', null, 'chofer', (select id from equipos where identificador = 'T-01')),
  ('Juan Ramón', null, 'operador', null),
  ('Andrés Ruiz', null, 'chofer', null),
  ('Cristian Aveiro', null, 'referente', null);
