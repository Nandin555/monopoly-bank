create table public.quartier_rooms (
 code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
 revision bigint not null default 0,
 document jsonb not null,
 updated_at timestamptz not null default now(),
 expires_at timestamptz not null default now() + interval '30 days'
);
create table public.quartier_presence (
 code text references public.quartier_rooms(code) on delete cascade,
 session_hash text not null,
 seen_at timestamptz not null default now(),
 primary key(code,session_hash)
);
create table public.quartier_rate (
 bucket text primary key,
 count integer not null check(count>0),
 expires_at timestamptz not null
);
alter table public.quartier_rooms enable row level security;
alter table public.quartier_presence enable row level security;
alter table public.quartier_rate enable row level security;
revoke all on public.quartier_rooms,public.quartier_presence,public.quartier_rate from anon,authenticated,public;
grant select,insert,update,delete on public.quartier_rooms,public.quartier_presence,public.quartier_rate to service_role;
create function public.quartier_rate_limit(p_bucket text,p_max integer)
returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 insert into public.quartier_rate(bucket,count,expires_at) values(p_bucket,1,now()+interval '2 minutes')
 on conflict(bucket) do update set count=public.quartier_rate.count+1 returning count into n;
 if random()<0.01 then delete from public.quartier_rate where expires_at<now(); end if;
 return n<=p_max;
end $$;
revoke all on function public.quartier_rate_limit(text,integer) from public,anon,authenticated;
grant execute on function public.quartier_rate_limit(text,integer) to service_role;
