-- Schema "Hôm nay ăn gì?" — chạy trong Supabase SQL editor.
create extension if not exists "pgcrypto";

create table if not exists restaurants (
  id uuid primary key default gen_random_uuid(),
  google_place_id text unique,
  name text not null,
  address text,
  lat double precision not null,
  lng double precision not null,
  photo_url text,
  google_rating numeric(2,1),
  google_ratings_total int default 0,
  price_level smallint,            -- 0..4 từ Google (nếu có)
  opening_hours jsonb,             -- {"periods":[{"open":{"day":0,"hour":8,"minute":0},"close":{...}}]}
  data_source text not null default 'google' check (data_source in ('google','osm','manual')),
  created_at timestamptz not null default now()
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  source text not null check (source in ('google','student')),
  author_name text not null default 'Ẩn danh',
  rating smallint not null check (rating between 1 and 5),
  comment text,
  price_paid int check (price_paid is null or price_paid between 0 and 2000000), -- VND/suất
  created_at timestamptz not null default now()
);
create index if not exists reviews_restaurant_idx on reviews(restaurant_id);

create table if not exists tags (
  id serial primary key,
  slug text unique not null,
  label text not null
);

create table if not exists restaurant_tags (
  restaurant_id uuid references restaurants(id) on delete cascade,
  tag_id int references tags(id) on delete cascade,
  primary key (restaurant_id, tag_id)
);

insert into tags (slug, label) values
  ('o-cam', 'Có ổ cắm'),
  ('wifi', 'Có wifi'),
  ('ngoi-hoc', 'Ngồi học được'),
  ('an-nhanh', 'Ăn nhanh <15 phút'),
  ('ship-truong', 'Ship tới trường')
on conflict (slug) do nothing;

-- RLS: ai cũng đọc; ai cũng gửi review sinh viên (demo); ghi còn lại qua service role.
alter table restaurants enable row level security;
alter table reviews enable row level security;
alter table tags enable row level security;
alter table restaurant_tags enable row level security;

create policy "read restaurants" on restaurants for select using (true);
create policy "read reviews" on reviews for select using (true);
create policy "read tags" on tags for select using (true);
create policy "read restaurant_tags" on restaurant_tags for select using (true);
create policy "insert student reviews" on reviews for insert with check (source = 'student');
