create type public.app_role as enum ('admin');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.grant_first_admin()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(42001);
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
revoke execute on function public.grant_first_admin() from public, anon, authenticated;
create trigger on_auth_user_first_admin after insert on auth.users for each row execute function public.grant_first_admin();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  emoji text not null default '🍎',
  nombre text not null,
  descripcion text not null default '',
  precio numeric(10,2) not null default 0 check (precio >= 0),
  unidad text not null default 'kg',
  tags text not null default '',
  foto_url text,
  orden integer not null default 0,
  created_at timestamptz not null default now()
);
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  emoji text not null default '🍎',
  nombre text not null,
  descripcion text not null default '',
  precio numeric(10,2) not null default 0 check (precio >= 0),
  antes numeric(10,2) check (antes >= 0),
  unidad text not null default 'kg',
  etiqueta text not null default 'Oferta',
  foto_url text,
  orden integer not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.products, public.offers to anon, authenticated;
grant insert, update, delete on public.products, public.offers to authenticated;
grant all on public.products, public.offers to service_role;
alter table public.products enable row level security;
alter table public.offers enable row level security;
create policy "Anyone reads products" on public.products for select to anon, authenticated using (true);
create policy "Admins insert products" on public.products for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update products" on public.products for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete products" on public.products for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Anyone reads offers" on public.offers for select to anon, authenticated using (true);
create policy "Admins insert offers" on public.offers for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update offers" on public.offers for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete offers" on public.offers for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admins upload product photos" on storage.objects for insert to authenticated with check (bucket_id = 'product-photos' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update product photos" on storage.objects for update to authenticated using (bucket_id = 'product-photos' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete product photos" on storage.objects for delete to authenticated using (bucket_id = 'product-photos' and (select public.has_role((select auth.uid()), 'admin')));

insert into public.products (emoji, nombre, descripcion, precio, tags, orden) values
('🍊','Naranjas de mesa','Dulces y jugosas',1.80,'fruta cítrico zumo',1),
('🍎','Manzanas','Crujientes, de cultivo local',2.20,'fruta',2),
('🍐','Peras','Maduras y en su punto',2.40,'fruta',3),
('🍌','Plátanos','De Canarias',2.10,'fruta banana',4),
('🍇','Uvas','Sin pepitas',3.50,'fruta',5),
('🍓','Fresas','Recién llegadas',4.00,'fruta berries',6),
('🍅','Tomates de la huerta','Con sabor de verdad',2.90,'verdura hortaliza ensalada',7),
('🥕','Zanahorias','Para guisos y zumos',1.20,'verdura hortaliza',8),
('🍋','Limones','Ideales para aliñar y cocinar',2.50,'fruta cítrico',9),
('🥝','Kiwis','Ricos en vitamina C',3.20,'fruta',10),
('🍑','Melocotones','Maduros y aromáticos',3.00,'fruta verano durazno',11),
('🍒','Cerezas','De temporada, muy dulces',7.50,'fruta verano',12),
('🥑','Aguacates','Listos para comer',4.50,'fruta palta',13),
('🥔','Patatas','Para freír, cocer o asar',1.00,'verdura hortaliza papas',14),
('🧅','Cebollas','Dulces, de la zona',1.10,'verdura hortaliza',15),
('🥒','Pepinos','Frescos para ensalada',1.90,'verdura hortaliza ensalada',16);
insert into public.offers (emoji, nombre, descripcion, precio, antes, unidad, etiqueta, orden) values
('🍓','Fresas','Bandeja de 500 g, recién llegadas',3.00,4.00,'kg','Solo hoy',1),
('🍊','Saco de naranjas (5 kg)','Perfectas para zumo',7.00,9.00,'','Oferta',2),
('🍌','Plátanos','De Canarias, en su punto',1.60,2.10,'kg','Oferta',3);