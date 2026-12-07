# Настройка уведомлений о записях (WhatsApp + MAX + Telegram)

Код серверной функции лежит в `supabase/functions/notify-booking/index.ts`.
Токены и ключи хранятся **только в секретах Supabase** — во фронтенд и GitHub они не попадают.

Все 3 канала независимы: сейчас можно подключить **только WhatsApp** (бесплатно на тарифе GREEN-API Developer — до 3 чатов/групп), а **MAX** (когда подключится владелец) или **Telegram** дописать позже — просто добавив секреты, без изменения кода.

---

## Шаг 1. Подключить WhatsApp в GREEN-API (бесплатно, ~3 минуты)

1. Зайдите на `https://console.green-api.com/` и зарегистрируйтесь.
2. Нажмите **Создать инстанс** → выберите канал **WhatsApp** и бесплатный тариф **Developer (0 ₽/мес, до 3 чатов/групп)**.
3. Откройте созданный инстанс → отсканируйте **QR-код** телефоном (в WhatsApp: *Настройки → Связанные устройства → Привязать устройство*). Дождитесь статуса **Авторизован**.
   > Совет: на тарифе Developer лучше всегда отправлять в **один и тот же чат** (номер владельца или 1 общую группу барберов), чтобы не расходовать лимит в 3 чата.
4. Скопируйте со страницы инстанса 3 значения:
   - `apiUrl` (например, `https://7103.api.greenapi.com`)
   - `idInstance` (число, например `7103123456`)
   - `apiTokenInstance` (длинная строка-токен)

**Как указать получателя (`GREEN_WA_CHAT_ID`):**
- Личка владельца: просто номер с `7` — `79966786682@c.us` (или просто `79966786682`, функция сама добавит `@c.us`).
- Группа WhatsApp: `120363012345678901@g.us` (ID группы можно посмотреть в консоли GREEN-API через метод `getChats`).
- Несколько получателей (до 3 на бесплатном тарифе): через запятую, например `79966786682@c.us,79991234567@c.us`.

---

## Шаг 2. Загрузить Edge Function в Supabase (прямо в браузере, без CLI)

1. Откройте **Supabase Dashboard** → ваш проект `wzkdpgpnjhzjphlqehkl` → **Edge Functions**.
2. Нажмите **Deploy a new function** → **Via Editor**.
3. Имя функции: **`notify-booking`**.
4. Полностью замените шаблонный код содержимым файла `supabase/functions/notify-booking/index.ts`.
5. В настройках функции (**Details / Settings**) отключите **Verify JWT** (если включён) — функция защищена собственным секретным заголовком `x-berkut-webhook-secret`.
6. Нажмите **Deploy**.

---

## Шаг 3. Добавить секреты в Supabase

Перейдите в **Edge Functions → Secrets** и добавьте:

| Имя секрета | Значение |
|---|---|
| `WEBHOOK_SECRET` | Придумайте случайную длинную строку (32+ символа, латиница и цифры) — понадобится в Шаге 4 |
| `GREEN_WA_API_URL` | `apiUrl` из GREEN-API (начинается с `https://`) |
| `GREEN_WA_ID_INSTANCE` | `idInstance` из GREEN-API |
| `GREEN_WA_API_TOKEN` | `apiTokenInstance` из GREEN-API |
| `GREEN_WA_CHAT_ID` | Номер владельца (например `79966786682@c.us`) или ID группы `...@g.us` |

**Необязательные флаги:**
- `NOTIFY_STATUS_CHANGES` = `true` — если нужно слать уведомление ещё и при смене статуса/отмене в `/admin` (тогда в Шаге 4 отметьте и `Update`).
- `NOTIFY_SLOT_BLOCKS` = `true` — если нужно уведомлять о ручном закрытии слота в `/admin` (по умолчанию выключено).

---

## Шаг 4. Создать Database Webhook на таблицу `bookings`

1. В Supabase Dashboard откройте **Database → Webhooks** (если просит включить — нажмите **Enable Webhooks**).
2. Нажмите **Create a new hook**:
   - **Name:** `notify_booking_on_insert`
   - **Table:** `public.bookings`
   - **Events:** отметьте **`Insert`** *(и `Update`, только если включили `NOTIFY_STATUS_CHANGES=true`)*
   - **Type:** `Supabase Edge Functions`
   - **Edge Function:** `notify-booking`
   - **HTTP Headers:** нажмите **Add new header**:
     - Name: `x-berkut-webhook-secret`
     - Value: *точно такая же строка, как в секрете `WEBHOOK_SECRET`*
3. Нажмите **Create webhook**.

---

## Шаг 5. Проверить

Оформите тестовую запись на `https://barberberkut.github.io/` — через 1–3 секунды в WhatsApp придёт сообщение:

```text
БЕРКУТ · Новая запись (BRK-A1B2C3)

Дата: 8 декабря (вт), 15:00 (1 ч)
Клиент: Алексей
Телефон: +7 (999) 123-45-67
Мастер: любой свободный
Услуги: Стрижка + борода
Сумма: 1 900 ₽

Админка: https://barberberkut.github.io/admin/
```

После проверки удалите тестовую запись в `/admin`.

---

## Как потом добавить MAX (когда владелец отсканирует QR)

Код менять **не нужно**. В том же кабинете GREEN-API (`console.green-api.com`):
1. Создайте бесплатный инстанс **MAX (Developer, 0 ₽/мес, до 3 чатов)** и привяжите телефон владельца.
2. В **Supabase → Edge Functions → Secrets** добавьте 4 секрета:
   - `GREEN_MAX_API_URL`
   - `GREEN_MAX_ID_INSTANCE`
   - `GREEN_MAX_API_TOKEN`
   - `GREEN_MAX_CHAT_ID` (номер `79966786682@c.us` или числовой `chatId` — лучше всегда в одном формате!)
3. Сразу начнёт приходить **одновременно и в WhatsApp, и в MAX**.

*(Если захотите добавить и **Telegram** — просто задайте `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID`.)*
