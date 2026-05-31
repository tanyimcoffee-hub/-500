-- ============================================================
-- Joan500 – โครงสร้างฐานข้อมูล Supabase
-- วิธีใช้: Supabase Dashboard > SQL Editor > วางทั้งหมดนี้ > Run
-- ============================================================

-- 1) ตารางสินค้า ------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  code        text unique not null,
  name        text not null,
  category    text not null,
  price       text default 'สอบถามราคา',
  description text default '',
  image_url   text,
  featured    boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_sort_idx     on public.products (sort_order, created_at);

-- อัปเดต updated_at อัตโนมัติเมื่อมีการแก้ไข
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 2) Row Level Security (RLS) ----------------------------------
alter table public.products enable row level security;

-- ทุกคน (ลูกค้า) อ่านสินค้าได้
drop policy if exists "public read products" on public.products;
create policy "public read products"
  on public.products for select
  to anon, authenticated
  using (true);

-- เฉพาะผู้ที่ล็อกอินแล้ว (แอดมิน) เพิ่ม/แก้/ลบได้
drop policy if exists "admin insert products" on public.products;
create policy "admin insert products"
  on public.products for insert
  to authenticated
  with check (true);

drop policy if exists "admin update products" on public.products;
create policy "admin update products"
  on public.products for update
  to authenticated
  using (true) with check (true);

drop policy if exists "admin delete products" on public.products;
create policy "admin delete products"
  on public.products for delete
  to authenticated
  using (true);

-- 3) Storage bucket สำหรับรูปสินค้า ----------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- ทุกคนดูรูปได้
drop policy if exists "public read images" on storage.objects;
create policy "public read images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

-- เฉพาะแอดมินอัปโหลด/แก้/ลบรูปได้
drop policy if exists "admin upload images" on storage.objects;
create policy "admin upload images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images');

drop policy if exists "admin update images" on storage.objects;
create policy "admin update images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images');

drop policy if exists "admin delete images" on storage.objects;
create policy "admin delete images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images');

-- 4) (ทางเลือก) เพิ่มสินค้าตัวอย่างเริ่มต้น ---------------------
-- insert into public.products (code, name, category, price, description, featured)
-- values ('J500-OT01', 'Vespa วินเทจ', 'Other', 'สอบถามราคา', 'ไอเท็มพิเศษหมวด Other', true)
-- on conflict (code) do nothing;
