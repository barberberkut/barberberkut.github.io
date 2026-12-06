# Барбершоп «БЕРКУТ» — онлайн-запись и админ-панель

**Адрес:** Москва, Люблинская улица, 102А, 109369 • этаж 1 (ТЦ «Марьинский пассаж», вход с улицы)  
**График:** Ежедневно, 10:00 – 22:00  
**Телефон:** +7 (996) 678-66-82  
**Сайт:** https://barberberkut.github.io/

## Стек
- React 19 + TypeScript (strict)
- Vite 6 (строгий production CSP, `sourcemap: false`)
- Tailwind CSS 3 (`darkMode: 'class'`, строгий чёрно-белый монохром)
- Framer Motion 12 + Lucide React
- WebGL1 `ShaderBackground` (автономная монохромная плазма без `backdrop-blur` и без реакции на курсор)
- `@supabase/supabase-js` (PostgreSQL + `FORCE ROW LEVEL SECURITY` + `public.admin_users` whitelist + `public.service_catalog` + RPC `get_booked_slots` + Auth + Realtime)

## Быстрый старт

```bash
npm install
cp .env.example .env
# Заполните VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в .env
npm run dev
```

> Если `.env` ещё не заполнен, сайт работает в безопасном локальном режиме предпросмотра (`localStorage`).

## Подключение Supabase

1. Создайте проект на [supabase.com](https://supabase.com).
2. Откройте **SQL Editor → New query**, вставьте содержимое `supabase/schema.sql` и нажмите **Run**.
3. Откройте **Authentication → Providers → Email** и **отключите** `Enable sign ups`.
4. Откройте **Authentication → Users → Add user → Create new user** и создайте аккаунт администратора (Email + надёжный пароль, отметьте `Auto Confirm User`).
5. **Обязательно** добавьте email администратора в белый список `public.admin_users` (выполните в SQL Editor):
   ```sql
   insert into public.admin_users (email)
   values ('ваш_email@example.com')
   on conflict (email) do nothing;
   ```
6. В **Project Settings → API** скопируйте **Project URL** и **anon public key** в `.env` (локально) и в **GitHub Actions Secrets** (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) для деплоя на GitHub Pages.

## Безопасность
- **CSP + Referrer Policy:** строгий `<meta http-equiv="Content-Security-Policy">` в production-сборке (`script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `upgrade-insecure-requests`), без inline-скриптов (`public/theme-init.js`), `sourcemap: false`, `public/.well-known/security.txt`.
- **Защита формы записи:** скрытое honeypot-поле `website`, минимальное время заполнения контактов (`1.8 с`), клиентский rate-limit (`25 с` / `4 в час`), канонический пересчёт прайса и санитизация `.ics`.
- **Серверная защита (`supabase/schema.sql`):** fail-closed RLS через `public.admin_users`, автоматический серверный пересчёт `total_price`/`duration_minutes` из `public.service_catalog`, анти-спам триггер (макс. 3 активные записи на номер, 2 за 10 мин, 25 глобально за 5 мин), `pg_advisory_xact_lock` против race condition, `set search_path = public` на всех функциях.
- **Админ-панель:** JWT хранится только в `sessionStorage`, устойчивый `localStorage` brute-force lockout (`5–120 с`), автовыход через 30 мин бездействия, валидация `tel:` / WhatsApp / Telegram ссылок.

## Живой фон
Автономный WebGL1-компонент `ShaderBackground` (`src/components/ui/hero.tsx`), подключённый через `src/components/LiveBackgroundSlot.tsx` в изолированном GPU-слое `.plasma-stage` (`100lvh`, `preserveDrawingBuffer: true`, фильтрация ресайза адресной строки мобильных браузеров `<180px`, восстановление после `webglcontextlost`, `saturation: 0`, `grain: 0`, поддержка `prefers-reduced-motion`).

## Реальные фото мастеров
Положите фотографии в `public/barbers/` и добавьте поле `photoUrl: '/barbers/имя.jpg'` в массив `BARBERS` в `src/data/barbershop.ts`.
