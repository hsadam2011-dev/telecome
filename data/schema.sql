-- Run in Postgres (Supabase / Neon) when you are ready for a cloud database
create table requests (id bigserial primary key, kind text not null, name text, phone text, detail text, created_at timestamptz default now());
create table catalog (id bigserial primary key, category text not null, name text not null, info text, price numeric(10,2));
alter table requests enable row level security;
alter table catalog enable row level security;
