create extension if not exists pg_cron;
select cron.schedule('forkcast-expire-meals','15 * * * *',$job$delete from forkcast_private.events where expires_at<=now()$job$);
create table forkcast_private.request_limits(bucket timestamptz not null, category text not null, hits integer not null default 1, primary key(bucket,category));
alter table forkcast_private.request_limits enable row level security;
revoke all on forkcast_private.request_limits from public,anon,authenticated;
grant select,insert,update,delete on forkcast_private.request_limits to service_role;
create function public.forkcast_limit(category text) returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer; cap integer;
begin
 if category not in ('create','join','other') then return false; end if;
 cap:=case category when 'create' then 60 when 'join' then 180 else 1200 end;
 insert into forkcast_private.request_limits as r(bucket,category,hits) values(date_trunc('minute',now()),category,1)
 on conflict(bucket,category) do update set hits=least(r.hits+1,1201) returning hits into n;
 return n<=cap;
end $$;
revoke all on function public.forkcast_limit(text) from public,anon,authenticated;
grant execute on function public.forkcast_limit(text) to service_role;
select cron.schedule('forkcast-expire-limits','25 * * * *',$job$delete from forkcast_private.request_limits where bucket<now()-interval '2 hours'$job$);