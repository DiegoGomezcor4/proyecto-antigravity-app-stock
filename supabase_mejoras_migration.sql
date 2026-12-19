-- Migración para mejoras.md (GeeksyStockWeb)
-- Ejecutar en Supabase -> SQL Editor -> New query -> Run

-- 1. Agregar columna de comentarios/notas a ventas
alter table sales
add column if not exists notes text;

-- 2. Crear tabla de configuración / datos de contacto del negocio (singleton id = 1)
create table if not exists business_settings (
  id integer primary key default 1,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  business_name text default 'GeeksyStockWeb',
  whatsapp text default '',
  email text default '',
  instagram text default '',
  address text default '',
  hours text default '',
  maps_url text default '',
  public_url text default '',
  welcome_message text default '¡Hola! Contactanos por cualquier consulta o pedido.'
);

-- Asegurar que exista la fila inicial
insert into business_settings (id, business_name)
values (1, 'GeeksyStockWeb')
on conflict (id) do nothing;

-- 3. Habilitar RLS y políticas seguras
alter table business_settings enable row level security;

drop policy if exists "Allow public read access to business_settings" on business_settings;
drop policy if exists "Allow authenticated users to insert business_settings" on business_settings;
drop policy if exists "Allow authenticated users to update business_settings" on business_settings;

-- Lectura pública (para catálogo, botón WhatsApp y página del QR)
create policy "Allow public read access to business_settings"
on business_settings for select
using (true);

-- Escritura solo para administradores autenticados
create policy "Allow authenticated users to insert business_settings"
on business_settings for insert
to authenticated
with check (true);

create policy "Allow authenticated users to update business_settings"
on business_settings for update
to authenticated
using (true)
with check (true);
