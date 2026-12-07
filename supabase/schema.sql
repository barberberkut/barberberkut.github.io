-- =============================================================================
-- Барбершоп «БЕРКУТ» (Москва, Люблинская ул., 102А, 109369, этаж 1)
-- Усиленная схема PostgreSQL / Supabase (идемпотентная):
--   • Таблица-whitelist администраторов `public.admin_users` (fail-closed)
--   • Серверный справочник услуг `public.service_catalog` (защита от подмены цен)
--   • Серверный rate-limit и анти-спам (по номеру телефона и глобальный)
--   • Защита от race condition при пересечении слотов (`pg_advisory_xact_lock`)
--   • Строгий Row Level Security (`FORCE ROW LEVEL SECURITY`)
--   • Безопасный RPC `get_booked_slots` (без персональных данных клиентов)
--   • Realtime для авторизованного администратора
--
-- Как применить:
--   1. Supabase Dashboard -> SQL Editor -> New query -> вставьте скрипт -> Run
--   2. Authentication -> Providers -> Email -> ОТКЛЮЧИТЕ «Enable sign ups»
--   3. Authentication -> Users -> Add user -> создайте аккаунт администратора
--   4. Добавьте email администратора в белый список (выполните в SQL Editor):
--        insert into public.admin_users (email) values ('ВАШ_EMAIL@example.com')
--        on conflict (email) do nothing;
-- =============================================================================

create extension if not exists pgcrypto;

-- 1. Белый список администраторов (fail-closed: даже при включённой регистрации
--    посторонний пользователь НЕ получит доступ к базе записей)
create table if not exists public.admin_users (
  email text primary key
    check (email = lower(trim(email)) and position('@' in email) > 1),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.admin_users force row level security;
revoke all on table public.admin_users from public, anon, authenticated;

create or replace function public.is_berkut_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (
    auth.role() = 'authenticated'
    and (
      coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
      or exists (
        select 1
        from public.admin_users a
        where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );
$$;

revoke all on function public.is_berkut_admin() from public;
grant execute on function public.is_berkut_admin() to authenticated;

-- 2. Серверный справочник услуг и цен (защита от подмены total_price на клиенте)
create table if not exists public.service_catalog (
  id text primary key,
  name text not null,
  price integer not null check (price between 100 and 100000),
  duration integer not null check (duration between 10 and 240),
  active boolean not null default true
);

alter table public.service_catalog enable row level security;
alter table public.service_catalog force row level security;
revoke all on table public.service_catalog from public, anon, authenticated;
grant select on table public.service_catalog to anon, authenticated;

drop policy if exists "read_active_services" on public.service_catalog;
create policy "read_active_services"
  on public.service_catalog
  for select
  to anon, authenticated
  using (active = true);

insert into public.service_catalog (id, name, price, duration, active) values
  ('mens-haircut', 'Стрижка мужская', 1100, 30, true),
  ('scissors-haircut', 'Стрижка ножницами', 1500, 30, true),
  ('kids-haircut', 'Детская стрижка', 700, 30, true),
  ('buzz-cut', 'Машинкой под одну насадку', 500, 15, true),
  ('beard-modeling', 'Моделирование бороды', 900, 30, true),
  ('straight-razor-shave', 'Бритьё опасным лезвием', 900, 30, true),
  ('beard-camouflage', 'Камуфляж бороды', 700, 30, true),
  ('combo-haircut-beard', 'Стрижка + борода', 1900, 60, true),
  ('combo-haircut-beard-wax', 'Стрижка + борода + воск', 2300, 60, true),
  ('combo-father-son', 'Папа + сын', 1500, 60, true),
  ('combo-haircut-wax', 'Стрижка + воск', 1400, 30, true),
  ('combo-beard-wax', 'Моделирование бороды + воск', 1300, 30, true),
  ('combo-scrub-mask', 'Скраб + маска', 700, 30, true),
  ('head-camouflage', 'Камуфляж головы', 1000, 30, true),
  ('waxing', 'Эпиляция воском', 400, 15, true),
  ('patches', 'Патчи', 100, 15, true)
on conflict (id) do update
set name = excluded.name,
    price = excluded.price,
    duration = excluded.duration,
    active = excluded.active;

-- 3. Таблица записей клиентов
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique
    check (booking_code ~ '^BRK-[A-Z0-9]{6}$'),

  client_name text not null
    check (char_length(trim(client_name)) between 2 and 60),
  client_phone text not null
    check (client_phone ~ '^\+7[3489][0-9]{9}$'),

  barber_id text not null
    check (barber_id in ('any', 'kemran', 'khusen', 'shukhrat')),
  barber_name text not null
    check (char_length(trim(barber_name)) between 2 and 60),

  booking_date date not null
    check (
      booking_date >= ((now() at time zone 'Europe/Moscow')::date - interval '1 day')
      and booking_date <= ((now() at time zone 'Europe/Moscow')::date + interval '30 days')
    ),
  booking_time text not null
    check (booking_time ~ '^(1[0-9]|20):(00|30)$' or booking_time = '21:00'),

  services jsonb not null
    check (
      jsonb_typeof(services) = 'array'
      and jsonb_array_length(services) between 1 and 12
      and octet_length(services::text) <= 4096
    ),
  total_price integer not null
    check (total_price between 100 and 100000),
  duration_minutes integer not null
    check (duration_minutes between 10 and 300),

  preferences text[] not null default '{}'
    check (coalesce(array_length(preferences, 1), 0) <= 6),
  comment text not null default ''
    check (char_length(comment) <= 200),

  status text not null default 'new'
    check (status in ('new', 'confirmed', 'completed', 'cancelled')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.bookings is
  'Онлайн-записи клиентов барбершопа «БЕРКУТ» (Люблинская ул., 102А)';

-- 4. Индексы
create index if not exists idx_bookings_date_time
  on public.bookings (booking_date asc, booking_time asc);

create index if not exists idx_bookings_date_barber_status
  on public.bookings (booking_date, barber_id, status);

create index if not exists idx_bookings_phone_created
  on public.bookings (client_phone, created_at desc);

create index if not exists idx_bookings_created_at
  on public.bookings (created_at desc);

create unique index if not exists uq_bookings_active_barber_slot
  on public.bookings (booking_date, booking_time, barber_id)
  where status in ('new', 'confirmed') and barber_id <> 'any';

-- 5. Триггер обновления updated_at (с фиксированным search_path)
create or replace function public.set_bookings_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row
  execute function public.set_bookings_updated_at();

-- 6. Серверная валидация, автопересчёт цен и анти-спам rate-limit для анонимных вставок
create or replace function public.enforce_booking_security()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  msk_now timestamp;
  msk_today date;
  start_min integer;
  rebuilt_services jsonb;
  calc_price integer;
  calc_duration integer;
  active_phone_count integer;
  recent_phone_count integer;
  global_recent_count integer;
begin
  -- Очищаем имя и комментарий от управляющих символов и HTML-скобок
  new.client_name := left(trim(regexp_replace(new.client_name, '[\x00-\x1F\x7F<>{}[\]`$\\;]', '', 'g')), 60);
  new.comment := left(trim(regexp_replace(coalesce(new.comment, ''), '[\x00-\x1F\x7F<>{}[\]`$\\;]', '', 'g')), 200);

  if char_length(new.client_name) < 2 then
    raise exception 'Укажите корректное имя (минимум 2 символа).' using errcode = '23514';
  end if;

  -- Отсекаем номера из 10 одинаковых цифр (например +79999999999)
  if substring(new.client_phone from 3) ~ '^(\d)\1{9}$' then
    raise exception 'Укажите реальный номер телефона.' using errcode = '23514';
  end if;

  -- Каноническое имя мастера
  new.barber_name := case new.barber_id
    when 'any' then 'Любой мастер'
    when 'kemran' then 'Кемран'
    when 'khusen' then 'Хусен'
    when 'shukhrat' then 'Шухрат'
    else null
  end;
  if new.barber_name is null then
    raise exception 'Некорректный мастер.' using errcode = '23514';
  end if;

  -- Для не-админов (anon) включаем жёсткий пересчёт прайса и анти-спам
  if not public.is_berkut_admin() then
    new.status := 'new';

    msk_now := now() at time zone 'Europe/Moscow';
    msk_today := msk_now::date;

    if new.booking_date < msk_today or new.booking_date > (msk_today + 14) then
      raise exception 'Онлайн-запись доступна на ближайшие 14 дней.' using errcode = 'P0001';
    end if;

    -- Пересобираем услуги, цену и длительность строго из server-side каталога
    select
      jsonb_agg(
        jsonb_build_object(
          'id', sc.id,
          'name', sc.name,
          'price', sc.price,
          'duration', sc.duration
        )
        order by sc.id
      ),
      coalesce(sum(sc.price), 0),
      coalesce(sum(sc.duration), 0)
    into rebuilt_services, calc_price, calc_duration
    from (
      select distinct elem ->> 'id' as sid
      from jsonb_array_elements(new.services) as elem
    ) req
    join public.service_catalog sc
      on sc.id = req.sid and sc.active = true;

    if rebuilt_services is null or calc_price <= 0 or calc_duration <= 0 then
      raise exception 'Выберите корректные услуги из прайс-листа.' using errcode = '23514';
    end if;

    new.services := rebuilt_services;
    new.total_price := calc_price;
    new.duration_minutes := least(calc_duration, 300);

    -- Проверяем, что визит укладывается в часы работы до 22:00 и не в прошлом
    start_min := split_part(new.booking_time, ':', 1)::integer * 60
               + split_part(new.booking_time, ':', 2)::integer;

    if start_min + new.duration_minutes > 22 * 60 then
      raise exception 'Выбранные услуги не успеют завершиться до закрытия (22:00).' using errcode = 'P0001';
    end if;

    if new.booking_date = msk_today
       and start_min <= (extract(hour from msk_now)::integer * 60 + extract(minute from msk_now)::integer + 10) then
      raise exception 'Это время уже прошло. Выберите более поздний слот.' using errcode = 'P0001';
    end if;

    -- Анти-спам 1: максимум 3 активные записи на один телефон
    select count(*) into active_phone_count
    from public.bookings
    where client_phone = new.client_phone
      and status in ('new', 'confirmed')
      and booking_date >= msk_today;

    if active_phone_count >= 3 then
      raise exception 'На этот номер уже оформлено 3 активные записи. Позвоните нам для изменения.' using errcode = 'P0001';
    end if;

    -- Анти-спам 2: максимум 2 заявки с одного номера за 10 минут
    select count(*) into recent_phone_count
    from public.bookings
    where client_phone = new.client_phone
      and created_at > now() - interval '10 minutes';

    if recent_phone_count >= 2 then
      raise exception 'Слишком частые запросы. Попробуйте через несколько минут.' using errcode = 'P0001';
    end if;

    -- Анти-спам 3: глобальный предохранитель от бот-флуда (25 заявок за 5 минут)
    select count(*) into global_recent_count
    from public.bookings
    where created_at > now() - interval '5 minutes';

    if global_recent_count >= 25 then
      raise exception 'Сервис временно перегружен. Запишитесь по телефону +7 (996) 678-66-82.' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_booking_security on public.bookings;
create trigger trg_enforce_booking_security
  before insert on public.bookings
  for each row
  execute function public.enforce_booking_security();

-- 7. Триггер проверки пересечения слотов + advisory-блокировка от race condition
create or replace function public.check_booking_slot_overlap()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_start integer;
  new_end   integer;
  conflict_exists boolean;
  peak_load integer;
  salon_capacity constant integer := 3;
begin
  if new.status not in ('new', 'confirmed') then
    return new;
  end if;

  -- Сериализуем все параллельные брони на дату до конца транзакции (и конкретных мастеров, и 'any')
  perform pg_advisory_xact_lock(
    hashtext('berkut_day:' || new.booking_date::text)
  );

  new_start := split_part(new.booking_time, ':', 1)::integer * 60
             + split_part(new.booking_time, ':', 2)::integer;
  new_end   := new_start + greatest(new.duration_minutes, 30);

  -- 1) Для конкретного мастера проверяем прямое пересечение у него
  if new.barber_id <> 'any' then
    select exists (
      select 1
      from public.bookings b
      where b.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
        and b.booking_date = new.booking_date
        and b.barber_id = new.barber_id
        and b.status in ('new', 'confirmed')
        and (
          new_start < (
            split_part(b.booking_time, ':', 1)::integer * 60
            + split_part(b.booking_time, ':', 2)::integer
            + greatest(b.duration_minutes, 30)
          )
          and new_end > (
            split_part(b.booking_time, ':', 1)::integer * 60
            + split_part(b.booking_time, ':', 2)::integer
          )
        )
    ) into conflict_exists;

    if conflict_exists then
      raise exception 'Выбранное время у этого мастера уже занято'
        using errcode = '23505';
    end if;
  end if;

  -- 2) Проверяем пиковую загрузку зала на каждом 15-минутном интервале (не более 3 одновременных кресел)
  select coalesce(max(tick_load), 0)
  into peak_load
  from (
    select
      count(distinct b.barber_id) filter (where b.barber_id <> 'any')
      + count(*) filter (where b.barber_id = 'any') as tick_load
    from generate_series(new_start, new_end - 1, 15) as tick(m)
    left join public.bookings b
      on b.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and b.booking_date = new.booking_date
      and b.status in ('new', 'confirmed')
      and tick.m >= (
        split_part(b.booking_time, ':', 1)::integer * 60
        + split_part(b.booking_time, ':', 2)::integer
      )
      and tick.m < (
        split_part(b.booking_time, ':', 1)::integer * 60
        + split_part(b.booking_time, ':', 2)::integer
        + greatest(b.duration_minutes, 30)
      )
    group by tick.m
  ) sub;

  if peak_load >= salon_capacity then
    raise exception 'На выбранное время все мастера уже заняты'
      using errcode = '23505';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_check_booking_slot_overlap on public.bookings;
create trigger trg_check_booking_slot_overlap
  before insert or update of booking_date, booking_time, barber_id, duration_minutes, status
  on public.bookings
  for each row
  execute function public.check_booking_slot_overlap();

-- 8. Строгие права и Row Level Security (RLS)
alter table public.bookings enable row level security;
alter table public.bookings force row level security;

revoke all on table public.bookings from public, anon, authenticated;

-- Анонимные гости могут ТОЛЬКО создавать новую запись (SELECT/UPDATE/DELETE закрыты!)
grant insert on table public.bookings to anon;

-- Полный доступ — только пользователям из `public.admin_users`
grant select, insert, update, delete on table public.bookings to authenticated;

drop policy if exists "anon_insert_booking" on public.bookings;
create policy "anon_insert_booking"
  on public.bookings
  for insert
  to anon
  with check (
    status = 'new'
    and barber_id in ('any', 'kemran', 'khusen', 'shukhrat')
    and char_length(trim(client_name)) between 2 and 60
    and client_phone ~ '^\+7[3489][0-9]{9}$'
    and total_price between 100 and 100000
    and duration_minutes between 10 and 300
  );

drop policy if exists "admin_select_bookings" on public.bookings;
create policy "admin_select_bookings"
  on public.bookings
  for select
  to authenticated
  using (public.is_berkut_admin());

drop policy if exists "admin_insert_bookings" on public.bookings;
create policy "admin_insert_bookings"
  on public.bookings
  for insert
  to authenticated
  with check (public.is_berkut_admin());

drop policy if exists "admin_update_bookings" on public.bookings;
create policy "admin_update_bookings"
  on public.bookings
  for update
  to authenticated
  using (public.is_berkut_admin())
  with check (
    public.is_berkut_admin()
    and status in ('new', 'confirmed', 'completed', 'cancelled')
  );

drop policy if exists "admin_delete_bookings" on public.bookings;
create policy "admin_delete_bookings"
  on public.bookings
  for delete
  to authenticated
  using (public.is_berkut_admin());

-- 9. Безопасная RPC-функция получения занятых слотов (без PII и без доступа к архиву)
create or replace function public.get_booked_slots(
  p_booking_date date,
  p_barber_id text default null
)
returns table (
  barber_id text,
  booking_time text,
  duration_minutes integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    b.barber_id,
    b.booking_time,
    b.duration_minutes
  from public.bookings b
  where p_booking_date between ((now() at time zone 'Europe/Moscow')::date - 1)
                           and ((now() at time zone 'Europe/Moscow')::date + 14)
    and b.booking_date = p_booking_date
    and b.status in ('new', 'confirmed')
    and (
      p_barber_id is null
      or p_barber_id = ''
      or p_barber_id = 'any'
      or b.barber_id = p_barber_id
    )
  order by b.booking_time asc;
$$;

revoke all on function public.get_booked_slots(date, text) from public;
grant execute on function public.get_booked_slots(date, text) to anon, authenticated;

-- 10. Realtime для админ-панели (RLS защищает чтение — события получает только admin)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'bookings'
  ) then
    alter publication supabase_realtime add table public.bookings;
  end if;
exception
  when undefined_object then
    null;
end $$;
