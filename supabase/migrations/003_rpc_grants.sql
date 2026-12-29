-- Explicitly restrict security-definer RPC execution to authenticated users.
revoke all on function public.is_family_member(uuid) from public, anon;
revoke all on function public.create_family(text) from public, anon;
revoke all on function public.create_pairing_invite(uuid) from public, anon;
revoke all on function public.redeem_pairing_invite(text,text) from public, anon;
grant execute on function public.is_family_member(uuid) to authenticated;
grant execute on function public.create_family(text) to authenticated;
grant execute on function public.create_pairing_invite(uuid) to authenticated;
grant execute on function public.redeem_pairing_invite(text,text) to authenticated;
