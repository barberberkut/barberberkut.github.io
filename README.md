# Барбершоп «БЕРКУТ» — онлайн-запись и админ-панель

**Адрес:** Москва, Люблинская улица, 102А, 109369 • этаж 1 (ТЦ «Марьинский пассаж», отдельный вход с улицы)  
**График:** Ежедневно, 10:00 – 22:00  
**Телефон:** +7 (996) 678-66-82

## Стек
- React 19 + TypeScript (strict)
- Vite 6
- Tailwind CSS 3 (`darkMode: 'class'`)
- Framer Motion 12
- Lucide React
- `@supabase/supabase-js` (PostgreSQL + RLS + RPC `get_booked_slots` + Auth + Realtime)

## Быстрый старт

```bash
npm install
cp .env.example .env
# Заполните VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в .env
npm run dev
```

> Если `.env` ещё не заполнен, сайт **не падает** — включается безопасный локальный режим предпросмотра (`localStorage`) с предупреждением в консоли браузера.

## Подключение Supabase

1. Создайте проект на [supabase.com](https://supabase.com).
2. Откройте **SQL Editor → New query**, вставьте содержимое `supabase/schema.sql` и нажмите **Run**.
3. Откройте **Authentication → Providers → Email** и **отключите** `Enable sign ups`, чтобы посторонние не могли зарегистрировать учётную запись администратора.
4. Откройте **Authentication → Users → Add user → Create new user** и создайте аккаунт администратора (Email + надёжный пароль, отметьте `Auto Confirm User`).
5. В **Project Settings → API** скопируйте **Project URL** и **anon public key** в файл `.env`.

## Живой фон

Подключён автономный Canvas-компонент `VerticalBarsNoise` (`src/components/ui/vertical-bars.tsx`), привязанный к обеим темам через `src/components/LiveBackgroundSlot.tsx` (`fixed inset-0 -z-10`, `animationSpeed = 0.0003`, `alpha = 0.25–0.35`, плавное перетекание цветов при смене темы, поддержка `prefers-reduced-motion`). Все карточки интерфейса полупрозрачны (`backdrop-blur-md`).

## Реальные фото мастеров

Положите фотографии в `public/barbers/` и добавьте поле `photoUrl: '/barbers/имя.jpg'` в массив `BARBERS` в `src/data/barbershop.ts`.
