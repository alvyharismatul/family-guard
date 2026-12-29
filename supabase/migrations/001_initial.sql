create extension if not exists pgcrypto;
create table if not exists public.families (id uuid primary key default gen_random_uuid(), name text not null, owner_user_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create table if not exists public.family_members (id uuid primary key default gen_random_uuid(), family_id uuid not null references public.families(id) on delete cascade, user_id uuid references auth.users(id) on delete cascade, display_name text not null, role text not null check (role in ('PARENT','CHILD')), created_at timestamptz not null default now());
create table if not exists public.devices (id uuid primary key default gen_random_uuid(), family_id uuid not null references public.families(id) on delete cascade, member_id uuid not null references public.family_members(id) on delete cascade, device_label text not null, platform text not null default 'ANDROID', sharing_enabled boolean not null default false, last_seen_at timestamptz, created_at timestamptz not null default now());
create table if not exists public.location_updates (id bigint generated always as identity primary key, device_id uuid not null references public.devices(id) on delete cascade, latitude double precision not null check(latitude between -90 and 90), longitude double precision not null check(longitude between -180 and 180), accuracy_m double precision, recorded_at timestamptz not null default now());
create table if not exists public.device_status (device_id uuid primary key references public.devices(id) on delete cascade, battery_percent smallint check(battery_percent between 0 and 100), is_charging boolean, network_state text, screen_time_minutes integer check(screen_time_minutes >= 0), updated_at timestamptz not null default now());
create table if not exists public.app_usage_daily (id bigint generated always as identity primary key, device_id uuid not null references public.devices(id) on delete cascade, usage_date date not null, app_label text not null, duration_minutes integer not null check(duration_minutes >= 0), unique(device_id, usage_date, app_label));
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.devices enable row level security;
alter table public.location_updates enable row level security;
alter table public.device_status enable row level security;
alter table public.app_usage_daily enable row level security;
-- No permissive policies are created in this starter. Add tested family-membership policies before enabling real data access.
-- Never expose a Supabase service-role key in browser code or Android APKs.
