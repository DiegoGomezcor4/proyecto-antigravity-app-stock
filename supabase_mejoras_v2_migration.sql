-- Migración v2 para GeeksyStockWeb
-- Incluye categorías, medio de pago, descuentos/recargos y Storage para fotos
-- Ejecutar en Supabase -> SQL Editor -> New query -> Run

-- 1. Categoría en productos
alter table products
add column if not exists category text default '';

-- 2. Notas, medio de pago y descuento/recargo en ventas
alter table sales
add column if not exists notes text;

alter table sales
add column if not exists payment_method text default 'Efectivo';

alter table sales
add column if not exists discount_percent numeric default 0;

-- 3. Bucket público para subir fotos de productos desde el celular
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

-- Políticas de Storage para product-images
drop policy if exists "Public read product images" on storage.objects;
drop policy if exists "Authenticated upload product images" on storage.objects;
drop policy if exists "Authenticated delete product images" on storage.objects;

create policy "Public read product images"
on storage.objects for select
using (bucket_id = 'product-images');

create policy "Authenticated upload product images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'product-images');

create policy "Authenticated delete product images"
on storage.objects for delete
to authenticated
using (bucket_id = 'product-images');
