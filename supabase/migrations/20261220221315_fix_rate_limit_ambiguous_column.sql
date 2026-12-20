create or replace function public.forkcast_limit(category text) returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer; cap integer;
begin
 if $1 is null or $1 not in ('create','join','other') then return false; end if;
 cap:=case $1 when 'create' then 60 when 'join' then 180 else 1200 end;
 insert into forkcast_private.request_limits as r(bucket,category,hits) values(date_trunc('minute',now()),$1,1)
 on conflict on constraint request_limits_pkey do update set hits=least(r.hits+1,1201) returning r.hits into n;
 return n<=cap;
end $$;
revoke all on function public.forkcast_limit(text) from public,anon,authenticated;
grant execute on function public.forkcast_limit(text) to service_role;