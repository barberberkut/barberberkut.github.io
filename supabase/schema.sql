-- =============================================================================
-- Барбершоп «БЕРКУТ» (Москва, Люблинская ул., 102А, 109369, этаж 1)
-- Схема базы данных, ограничения CHECK, Row Level Security (RLS),
-- безопасная RPC-функция get_booked_slots и Realtime для Supabase.
--
-- Как применить:
--   1. Откройте Supabase Dashboard -> SQL Editor -> New query
--   2. Вставьте весь этот скрипт целиком и нажмите Run
--   3. В Authentication -> Providers -> Email ОТКЛЮЧИТЕ «Enable sign ups»
--      (чтобы посторонние не могли зарегистрировать аккаунт администратора)
--   4. В Authentication -> Users -> Add user создайте аккаунт администратора
--      (Email + надёжный пароль).
-- =============================================================================

-- Расширение для генерации UUID (в Supabase обычно уже включено)
create extension if not exists pgcrypto;

-- 1. Таблица записей клиентов
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique
    check (booking_code ~ '^BRK-[A-Z0-9]{6}$'),

  -- Клиент (строгие ограничения длины и формата)
  client_name text not null
    check (char_length(trim(client_name)) between 2 and 60),
  client_phone text not null
    check (client_phone ~ '^\+7[0-9]{10}$'),

  -- Мастер
  barber_id text not null
    check (char_length(trim(barber_id)) between 2 and 40),
  barber_name text not null
    check (char_length(trim(barber_name)) between 2 and 60),

  -- Дата и время визита (московское время)
  booking_date date not null
    check (booking_date >= current_date - interval '1 day' and booking_date <= current_date + interval '60 days'),
  booking_time text not null
    check (booking_time ~ '^([01][0-9]|2[0-3]):(00|30)$'),

  -- Выбранные услуги (JSON-массив объектов {id, name, price, duration})
  services jsonb not null
    check (
      jsonb_typeof(services) = 'array'
      and jsonb_array_length(services) between 1 and 12
    ),
  total_price integer not null
    check (total_price between 100 and 100000),
  duration_minutes integer not null
    check (duration_minutes between 10 and 300),

  -- Пожелания и комментарий
  preferences text[] not null default '{}'
    check (coalesce(array_length(preferences, 1), 0) <= 6),
  comment text not null default ''
    check (char_length(comment) <= 200),

  -- Статус записи
  status text not null default 'new'
    check (status in ('new', 'confirmed', 'completed', 'cancelled')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.bookings is 'Онлайн-записи клиентов барбершопа «БЕРКУТ» (Люблинская ул., 102А)';

-- 2. Индексы для быстрых выборок и защиты от двойного бронирования
create index if not exists idx_bookings_date_time
  on public.bookings (booking_date asc, booking_time asc);

create index if not exists idx_bookings_date_barber_status
  on public.bookings (booking_date, barber_id, status);

-- Запрет двух активных записей к одному конкретному мастеру на одинаковые дату и время
create unique index if not exists uq_bookings_active_barber_slot
  on public.bookings (booking_date, booking_time, barber_id)
  where status in ('new', 'confirmed') and barber_id <> 'any';

-- 3. Триггер автоматического обновления updated_at
create or replace function public.set_bookings_updated_at()
returns trigger
language plpgsql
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

-- 4. Триггер дополнительной серверной проверки пересечения слотов по длительности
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
begin
  -- Пропускаем отменённые/выполненные и запись к «любому мастеру»
  if new.status not in ('new', 'confirmed') or new.barber_id = 'any' then
    return new;
  end if;

  new_start := split_part(new.booking_time, ':', 1)::integer * 60
             + split_part(new.booking_time, ':', 2)::integer;
  new_end   := new_start + greatest(new.duration_minutes, 30);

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

  return new;
end;
$$;

drop trigger if exists trg_check_booking_slot_overlap on public.bookings;
create trigger trg_check_booking_slot_overlap
  before insert or update of booking_date, booking_time, barber_id, duration_minutes, status
  on public.bookings
  for each row
  execute function public.check_booking_slot_overlap();

-- 5. Строгие права и Row Level Security (RLS)
alter table public.bookings enable row level security;
alter table public.bookings force row level security;

revoke all on table public.bookings from public;
revoke all on table public.bookings from anon;
revoke all on table public.bookings from authenticated;

-- Анонимные посетители могут ТОЛЬКО создавать новую запись (SELECT/UPDATE/DELETE закрыты!)
grant insert on table public.bookings to anon;

-- Авторизованный администратор (через Supabase Auth) имеет полный доступ
grant select, insert, update, delete on table public.bookings to authenticated;

drop policy if exists "anon_insert_booking" on public.bookings;
create policy "anon_insert_booking"
  on public.bookings
  for insert
  to anon
  with check (
    status = 'new'
    and char_length(trim(client_name)) between 2 and 60
    and client_phone ~ '^\+7[0-9]{10}$'
    and total_price > 0
    and duration_minutes between 10 and 300
  );

drop policy if exists "admin_select_bookings" on public.bookings;
create policy "admin_select_bookings"
  on public.bookings
  for select
  to authenticated
  using (true);

drop policy if exists "admin_insert_bookings" on public.bookings;
create policy "admin_insert_bookings"
  on public.bookings
  for insert
  to authenticated
  with check (true);

drop policy if exists "admin_update_bookings" on public.bookings;
create policy "admin_update_bookings"
  on public.bookings
  for update
  to authenticated
  using (true)
  with check (status in ('new', 'confirmed', 'completed', 'cancelled'));

drop policy if exists "admin_delete_bookings" on public.bookings;
create policy "admin_delete_bookings"
  on public.bookings
  for delete
  to authenticated
  using (true);

-- 6. Безопасная RPC-функция получения занятых слотов (БЕЗ имён и телефонов!)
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
  where b.booking_date = p_booking_date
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

comment on function public.get_booked_slots(date, text) is
  'Возвращает только занятые интервалы времени на указанную дату без персональных данных клиентов.';

-- 7. Включаем Realtime-обновления для админ-панели (идемпотентно)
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
