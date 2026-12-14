-- handle_new_user is only a trigger on auth.users; nobody should call it through the API.
-- Supabase grants EXECUTE to authenticated by default, which the init migration didn't revoke.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
