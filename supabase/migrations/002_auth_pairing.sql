-- Secure account, family creation, and one-time child pairing.
create extension if not exists pgcrypto;

create table if not exists public.pairing_invites (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  code_hash text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.pairing_invites enable row level security;

create or replace function public.is_family_member(target_family uuid)
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.family_members fm
    where fm.family_id = target_family and fm.user_id = auth.uid()
  );
$$;

create or replace function public.create_family(p_name text)
returns uuid language plpgsql security definer
set search_path = public
as $$
declare new_family_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(trim(p_name)) > 60 then
    raise exception 'Family name must be 2 to 60 characters';
  end if;
  insert into public.families(name, owner_user_id)
    values (trim(p_name), auth.uid()) returning id into new_family_id;
  insert into public.family_members(family_id,user_id,display_name,role)
    values (new_family_id,auth.uid(),'Parent','PARENT');
  return new_family_id;
end;
$$;

create or replace function public.create_pairing_invite(p_family_id uuid)
returns table(pairing_code text, expires_at timestamptz)
language plpgsql security definer
set search_path = public
as $$
declare raw_code text;
declare expiry timestamptz;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists (
    select 1 from public.family_members
    where family_id = p_family_id and user_id = auth.uid() and role = 'PARENT'
  ) then raise exception 'Only a parent in this family can create an invite'; end if;
  raw_code := upper(encode(gen_random_bytes(8),'hex'));
  expiry := now() + interval '30 minutes';
  insert into public.pairing_invites(family_id,code_hash,created_by,expires_at)
    values (p_family_id, encode(digest(raw_code,'sha256'),'hex'), auth.uid(), expiry);
  return query select raw_code, expiry;
end;
$$;

create or replace function public.redeem_pairing_invite(p_code text, p_display_name text)
returns uuid language plpgsql security definer
set search_path = public
as $$
declare invite_row public.pairing_invites%rowtype;
declare new_member_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(coalesce(p_code,'')) <> 16 or p_code !~ '^[A-Fa-f0-9]{16}$' then
    raise exception 'Invalid or expired pairing code';
  end if;
  if length(trim(coalesce(p_display_name,''))) < 1 or length(trim(p_display_name)) > 60 then
    raise exception 'Display name must be 1 to 60 characters';
  end if;
  select * into invite_row from public.pairing_invites
    where code_hash = encode(digest(upper(p_code),'sha256'),'hex')
      and used_at is null and expires_at > now()
    for update;
  if not found then raise exception 'Invalid or expired pairing code'; end if;
  if exists (select 1 from public.family_members where family_id=invite_row.family_id and user_id=auth.uid()) then
    raise exception 'This account is already a member of the family';
  end if;
  update public.pairing_invites set used_at=now() where id=invite_row.id;
  insert into public.family_members(family_id,user_id,display_name,role)
    values (invite_row.family_id,auth.uid(),trim(p_display_name),'CHILD')
    returning id into new_member_id;
  return new_member_id;
end;
$$;

create policy "family members can read their family"
on public.families for select to authenticated
using (public.is_family_member(id));

create policy "members can read family membership"
on public.family_members for select to authenticated
using (public.is_family_member(family_id));

grant execute on function public.is_family_member(uuid) to authenticated;
grant execute on function public.create_family(text) to authenticated;
grant execute on function public.create_pairing_invite(uuid) to authenticated;
grant execute on function public.redeem_pairing_invite(text,text) to authenticated;

-- Pairing tokens are never readable through table APIs; only the one-time RPC reveals a new code.
