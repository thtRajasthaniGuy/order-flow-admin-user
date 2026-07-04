-- ============================================================
-- OrderFlow — Supabase Schema
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- ── 1. sellers ───────────────────────────────────────────────────
create table if not exists public.sellers (
  id              bigserial primary key,
  seller_id       text unique not null,
  seller_name     text not null default '',
  seller_email    text not null default '',
  whatsapp        text not null default '',
  instagram       text not null default '',
  api_key         text unique not null,
  plan_expiry     timestamptz not null default (now() + interval '1 month'),
  currency        text not null default '₹',
  store_name      text not null default '',
  tagline         text not null default '',
  primary_color   text not null default '#B8860B',
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ── 2. orders ────────────────────────────────────────────────────
create table if not exists public.orders (
  id               bigserial primary key,
  seller_id        text not null references public.sellers(seller_id) on delete cascade,
  order_id         text unique not null,
  customer_name    text not null default '',
  customer_email   text not null default '',
  customer_whatsapp text not null default '',
  customer_instagram text not null default '',
  address          jsonb not null default '{}',
  items            jsonb not null default '[]',
  total_qty        integer not null default 1,
  payment_method   text not null default 'COD',
  status           text not null default 'new'
                     check (status in ('new','confirmed','packed','shipped','out_for_delivery','delivered','cancelled')),
  payment_status   text not null default 'pending'
                     check (payment_status in ('pending','received')),
  notes            text not null default '',
  amount           numeric(12,2) not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ── 3. reviews ───────────────────────────────────────────────────
create table if not exists public.reviews (
  id             bigserial primary key,
  seller_id      text not null references public.sellers(seller_id) on delete cascade,
  customer_name  text not null default '',
  rating         integer not null default 5 check (rating between 1 and 5),
  message        text not null default '',
  is_public      boolean not null default true,
  created_at     timestamptz not null default now()
);

-- ── 4. updated_at trigger ────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger sellers_updated_at before update on public.sellers
  for each row execute function public.set_updated_at();

create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

-- ── 5. Indexes ───────────────────────────────────────────────────
create index if not exists idx_orders_seller_id on public.orders(seller_id);
create index if not exists idx_orders_status    on public.orders(status);
create index if not exists idx_orders_created   on public.orders(created_at desc);
create index if not exists idx_reviews_seller   on public.reviews(seller_id);

-- ── 6. Row Level Security ─────────────────────────────────────────
-- Enable RLS on all tables
alter table public.sellers enable row level security;
alter table public.orders  enable row level security;
alter table public.reviews enable row level security;

-- PUBLIC read for sellers (needed for getConfig — customer page)
create policy "Public can read sellers"
  on public.sellers for select
  using (true);

-- PUBLIC insert for orders (customers place orders without auth)
create policy "Public can insert orders"
  on public.orders for insert
  with check (true);

-- Sellers can read their own orders (matched by seller_id + api_key via app logic)
-- The app validates credentials in JS before querying, then uses anon key.
-- For a production-hardened setup, use Supabase Auth + JWT claims instead.
create policy "Public can read orders"
  on public.orders for select
  using (true);

create policy "Public can update orders"
  on public.orders for update
  using (true);

-- PUBLIC read/insert for reviews
create policy "Public can read reviews"
  on public.reviews for select
  using (true);

create policy "Public can insert reviews"
  on public.reviews for insert
  with check (true);

-- ── 7. Sample seller (optional — remove in production) ────────────
-- insert into public.sellers (
--   seller_id, seller_name, seller_email, whatsapp, instagram,
--   api_key, plan_expiry, currency, store_name, tagline, primary_color, is_active
-- ) values (
--   'demo-seller-uuid-here',
--   'Demo Owner',
--   'demo@example.com',
--   '+919876543210',
--   '@demostore',
--   'DEMO_API_KEY_32_CHARS_HERE______',
--   now() + interval '12 months',
--   '₹',
--   'Demo Store',
--   'Quality products, delivered with love',
--   '#B8860B',
--   true
-- );
