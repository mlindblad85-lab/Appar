create table public.fyndradar_config(key text primary key, value text not null);
create table public.fyndradar_cats(id int primary key, name text not null, every_min int not null default 5, new_at timestamptz, auc_at timestamptz, auc_page int not null default 1);
create table public.fyndradar_prices(pk text primary key, model text not null, category_id int not null, suggested int, low int, high int, fetched_at timestamptz, prio real, cand jsonb, comps jsonb, queued_at timestamptz);
create index on public.fyndradar_prices(prio desc) where cand is not null;
create table public.fyndradar_items(id bigint generated always as identity primary key, source text not null, ext_id text not null, title text not null, url text not null, image text, kind text not null, price int, bids int, ends_at timestamptz, category_id int, model text, value int, low int, high int, score int not null default 0, wary boolean not null default false, hidden boolean not null default false, ended boolean not null default false, found_at timestamptz not null default now(), checked_at timestamptz, notified_at timestamptz, info jsonb, unique(source,ext_id));
create table public.fyndradar_push(endpoint text primary key, sub jsonb not null, created_at timestamptz not null default now());
alter table public.fyndradar_config enable row level security;
alter table public.fyndradar_cats enable row level security;
alter table public.fyndradar_prices enable row level security;
alter table public.fyndradar_items enable row level security;
alter table public.fyndradar_push enable row level security;
revoke all on public.fyndradar_config, public.fyndradar_cats, public.fyndradar_prices, public.fyndradar_items, public.fyndradar_push from anon, authenticated;

grant select, insert, update, delete on public.fyndradar_config, public.fyndradar_cats, public.fyndradar_prices, public.fyndradar_items, public.fyndradar_push to service_role;

insert into public.fyndradar_config values('cron_key',encode(extensions.gen_random_bytes(24),'hex')),('mail_key',encode(extensions.gen_random_bytes(24),'hex'));

create function public.fyndradar_ok(p_code text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists(select 1 from public.fyndradar_config where key='access_hash' and value=encode(extensions.digest(p_code,'sha256'),'hex')) $$;

create function public.fyndradar_call(p_body jsonb default '{}') returns bigint language plpgsql security definer set search_path to '' as $$
declare k text; rid bigint; begin
  select value into k from public.fyndradar_config where key='cron_key';
  select net.http_post(url:='https://zlmtmewpxsmbeifuarrr.supabase.co/functions/v1/fyndradar',headers:=jsonb_build_object('Content-Type','application/json','x-cron-key',k),body:=p_body,timeout_milliseconds:=55000) into rid;
  return rid; end $$;

create function public.fyndradar_feed(p_code text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.fyndradar_ok(p_code) then return null; end if;
  return jsonb_build_object(
    'status',(select value::jsonb from public.fyndradar_config where key='status'),
    'settings',(select value::jsonb from public.fyndradar_config where key='settings'),
    'vapid',(select value from public.fyndradar_config where key='vapid_public'),
    'klaravik_last',(select value from public.fyndradar_config where key='klaravik_last'),
    'deals',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from (select id,title,url,image,kind,price,bids,ends_at,value,wary,found_at,info from public.fyndradar_items where source='tradera' and not hidden and not ended and found_at>now()-case when kind='bil' then interval '7 days' else interval '48 hours' end and (kind<>'auktion' or ends_at between now()+interval '10 minutes' and now()+interval '6 hours') order by score desc limit 23) t),
    'auctions',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from (select id,title,url,image,kind,price,bids,ends_at,value,wary,found_at,info from public.fyndradar_items where source='tradera' and kind='auktion' and not hidden and not ended and ends_at between now()+interval '10 minutes' and now()+interval '25 hours' order by ends_at limit 40) t),
    'klaravik',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from (select id,title,url,found_at from public.fyndradar_items where source='klaravik' and not hidden order by found_at desc limit 30) t));
end $$;

create function public.fyndradar_hide(p_code text,p_item bigint) returns boolean language plpgsql security definer set search_path to '' as $$
begin if not public.fyndradar_ok(p_code) then return false; end if; update public.fyndradar_items set hidden=true where id=p_item; return true; end $$;

create function public.fyndradar_settings(p_code text,p_min_save int,p_push_ratio numeric) returns boolean language plpgsql security definer set search_path to '' as $$
begin if not public.fyndradar_ok(p_code) then return false; end if;
  insert into public.fyndradar_config values('settings',jsonb_build_object('min_save',least(greatest(p_min_save,100),50000),'push_ratio',least(greatest(p_push_ratio,0.1),0.6))::text) on conflict(key) do update set value=excluded.value; return true; end $$;

create function public.fyndradar_push_save(p_code text,p_sub jsonb) returns boolean language plpgsql security definer set search_path to '' as $$
begin if not public.fyndradar_ok(p_code) or coalesce(p_sub->>'endpoint','') !~ '^https://' then return false; end if;
  insert into public.fyndradar_push(endpoint,sub) values(p_sub->>'endpoint',p_sub) on conflict(endpoint) do update set sub=excluded.sub;
  perform public.fyndradar_call('{"test":true}'); return true; end $$;

create function public.fyndradar_push_delete(p_code text,p_endpoint text) returns boolean language plpgsql security definer set search_path to '' as $$
begin if not public.fyndradar_ok(p_code) then return false; end if; delete from public.fyndradar_push where endpoint=p_endpoint; return true; end $$;

revoke execute on function public.fyndradar_ok(text), public.fyndradar_call(jsonb) from public, anon, authenticated;

select cron.schedule('fyndradar','* * * * *','select public.fyndradar_call()');
-- access_hash (sha256 av åtkomstkoden) läggs in för hand och finns inte i koden.
-- TRADERA_APP_ID och TRADERA_APP_KEY ligger som hemligheter i Supabase.
