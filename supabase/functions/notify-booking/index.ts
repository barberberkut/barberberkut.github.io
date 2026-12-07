// Supabase Edge Function: notify-booking
// Уведомления о новых записях (и сменах статуса) в WhatsApp (GREEN-API),
// MAX (GREEN-API) и при желании Telegram.
//
// Все каналы независимы и включаются автоматически, если заданы их секреты
// в Supabase Dashboard -> Edge Functions -> Secrets.
// Без внешних зависимостей — можно вставить прямо в браузерный редактор Supabase.

interface BookedService {
  id?: string;
  name?: string;
  price?: number;
  duration?: number;
}

interface BookingRow {
  id?: string;
  booking_code?: string;
  client_name?: string;
  client_phone?: string;
  barber_id?: string;
  barber_name?: string;
  booking_date?: string;
  booking_time?: string;
  services?: BookedService[];
  total_price?: number;
  duration_minutes?: number;
  comment?: string;
  status?: string;
}

interface WebhookPayload {
  type?: 'INSERT' | 'UPDATE' | 'DELETE';
  table?: string;
  schema?: string;
  record?: BookingRow | null;
  old_record?: BookingRow | null;
}

const MONTHS_GEN_RU = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];
const WEEKDAYS_RU = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

const STATUS_LABELS: Record<string, string> = {
  new: 'Новая',
  confirmed: 'Подтверждена',
  completed: 'Выполнена',
  cancelled: 'Отменена',
};

const FETCH_TIMEOUT_MS = 10_000;
const ADMIN_URL = 'https://barberberkut.github.io/admin/';

/** Сравнение секрета за постоянное время (защита от timing-атак). */
function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i += 1) {
    diff |= ba[i] ^ bb[i];
  }
  return diff === 0;
}

function formatDateRu(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso ?? '—';
  const [y, m, d] = iso.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const wd = WEEKDAYS_RU[dt.getUTCDay()] ?? '';
  const month = MONTHS_GEN_RU[m - 1] ?? '';
  return `${d} ${month} (${wd})`;
}

function formatPriceRu(amount?: number): string {
  const n = Math.round(Number(amount ?? 0));
  return `${n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₽`;
}

function formatDurationRu(minutes?: number): string {
  const m = Math.max(0, Math.round(Number(minutes ?? 0)));
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem === 0 ? `${h} ч` : `${h} ч ${rem} мин`;
}

function formatPhoneRu(raw?: string): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('7')) {
    return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
  }
  return raw ?? '—';
}

function normalizeGreenChatIds(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((id) => {
      // Если указан просто номер телефона вроде +79966786682 или 89966786682 — приводим к 79966786682@c.us
      if (id.includes('@')) return id;
      const clean = id.replace(/[\s()+-]/g, '');
      if (/^8\d{10}$/.test(clean)) return `7${clean.slice(1)}@c.us`;
      if (/^7\d{10}$/.test(clean)) return `${clean}@c.us`;
      // Для MAX также допускается числовой chatId (включая отрицательный для групп)
      return id;
    });
}

function isSlotBlock(row: BookingRow): boolean {
  const list = Array.isArray(row.services) ? row.services : [];
  return list.length === 1 && list[0]?.id === 'slot-block';
}

function buildMessage(payload: WebhookPayload): string | null {
  const row = payload.record;
  if (!row) return null;

  // Технические блокировки слотов админом по умолчанию не шлём
  if (isSlotBlock(row) && Deno.env.get('NOTIFY_SLOT_BLOCKS') !== 'true') {
    return null;
  }

  const code = row.booking_code ?? '—';
  const dateStr = formatDateRu(row.booking_date);
  const timeStr = row.booking_time ?? '—';
  const durStr = formatDurationRu(row.duration_minutes);
  const name = row.client_name?.trim() || '—';
  const phone = formatPhoneRu(row.client_phone);
  const servicesList = (Array.isArray(row.services) ? row.services : [])
    .map((s) => s.name)
    .filter((n): n is string => Boolean(n && n.trim()));
  const servicesText = servicesList.length > 0 ? servicesList.join(', ') : '—';
  const priceStr = formatPriceRu(row.total_price);
  const barberLine =
    row.barber_id && row.barber_id !== 'any' && row.barber_name
      ? `Мастер: ${row.barber_name}`
      : 'Мастер: любой свободный';
  const comment = row.comment?.trim();

  if (payload.type === 'INSERT') {
    const header =
      row.status === 'confirmed'
        ? `БЕРКУТ · Запись добавлена вручную (${code})`
        : `БЕРКУТ · Новая запись (${code})`;

    const lines = [
      header,
      '',
      `Дата: ${dateStr}, ${timeStr} (${durStr})`,
      `Клиент: ${name}`,
      `Телефон: ${phone}`,
      barberLine,
      `Услуги: ${servicesText}`,
      `Сумма: ${priceStr}`,
    ];
    if (comment) lines.push(`Комментарий: ${comment}`);
    lines.push('', `Админка: ${ADMIN_URL}`);
    return lines.join('\n');
  }

  if (payload.type === 'UPDATE') {
    if (Deno.env.get('NOTIFY_STATUS_CHANGES') !== 'true') {
      return null;
    }
    const prevStatus = payload.old_record?.status ?? '';
    const nextStatus = row.status ?? '';
    if (!nextStatus || prevStatus === nextStatus) return null;

    const label = STATUS_LABELS[nextStatus] ?? nextStatus;
    return [
      `БЕРКУТ · Статус записи ${code}: ${label}`,
      `${dateStr}, ${timeStr} · ${name} (${phone})`,
      `Услуги: ${servicesText} · ${priceStr}`,
    ].join('\n');
  }

  return null;
}

async function sendGreenApi(
  channelLabel: 'whatsapp' | 'max',
  apiUrlRaw: string | undefined,
  idInstanceRaw: string | undefined,
  apiTokenRaw: string | undefined,
  chatIdsRaw: string | undefined,
  text: string
): Promise<{ channel: string; sent: number; errors: string[] } | null> {
  const apiUrl = apiUrlRaw?.trim().replace(/\/+$/, '');
  const idInstance = idInstanceRaw?.trim();
  const apiToken = apiTokenRaw?.trim();
  const chatIds = normalizeGreenChatIds(chatIdsRaw);

  if (!apiUrl || !idInstance || !apiToken || chatIds.length === 0) {
    return null;
  }
  if (!apiUrl.startsWith('https://')) {
    return { channel: channelLabel, sent: 0, errors: ['apiUrl must start with https://'] };
  }

  // Единый формат GREEN-API для WhatsApp и MAX:
  // POST {apiUrl}/waInstance{idInstance}/sendMessage/{apiTokenInstance}
  const endpoint = `${apiUrl}/waInstance${encodeURIComponent(idInstance)}/sendMessage/${encodeURIComponent(apiToken)}`;

  let sent = 0;
  const errors: string[] = [];

  for (const chatId of chatIds) {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatId, message: text }),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (resp.ok) {
        sent += 1;
      } else {
        const body = (await resp.text()).slice(0, 180);
        errors.push(`HTTP ${resp.status} for ${chatId}: ${body}`);
      }
    } catch (err) {
      errors.push(`Fetch error for ${chatId}: ${err instanceof Error ? err.message : 'unknown'}`);
    }
  }

  return { channel: channelLabel, sent, errors };
}

async function sendTelegram(
  botTokenRaw: string | undefined,
  chatIdsRaw: string | undefined,
  text: string
): Promise<{ channel: string; sent: number; errors: string[] } | null> {
  const botToken = botTokenRaw?.trim();
  const chatIds = (chatIdsRaw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (!botToken || chatIds.length === 0) return null;

  const endpoint = `https://api.telegram.org/bot${botToken}/sendMessage`;
  let sent = 0;
  const errors: string[] = [];

  for (const chatId of chatIds) {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (resp.ok) {
        sent += 1;
      } else {
        const body = (await resp.text()).slice(0, 180);
        errors.push(`HTTP ${resp.status} for ${chatId}: ${body}`);
      }
    } catch (err) {
      errors.push(`Fetch error for ${chatId}: ${err instanceof Error ? err.message : 'unknown'}`);
    }
  }

  return { channel: 'telegram', sent, errors };
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Fail-closed: без настроенного и совпавшего WEBHOOK_SECRET запросы отклоняются
  const expectedSecret = Deno.env.get('WEBHOOK_SECRET')?.trim();
  if (!expectedSecret) {
    console.error('WEBHOOK_SECRET is not configured');
    return new Response(JSON.stringify({ error: 'Server misconfigured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const providedSecret = req.headers.get('x-berkut-webhook-secret')?.trim() ?? '';
  if (!providedSecret || !timingSafeEqual(providedSecret, expectedSecret)) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let payload: WebhookPayload;
  try {
    payload = (await req.json()) as WebhookPayload;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (payload.schema !== 'public' || payload.table !== 'bookings') {
    return new Response(JSON.stringify({ ok: true, skipped: 'other_table' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const message = buildMessage(payload);
  if (!message) {
    return new Response(JSON.stringify({ ok: true, skipped: 'no_message' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const results = await Promise.all([
    sendGreenApi(
      'whatsapp',
      Deno.env.get('GREEN_WA_API_URL'),
      Deno.env.get('GREEN_WA_ID_INSTANCE'),
      Deno.env.get('GREEN_WA_API_TOKEN'),
      Deno.env.get('GREEN_WA_CHAT_ID'),
      message
    ),
    sendGreenApi(
      'max',
      Deno.env.get('GREEN_MAX_API_URL'),
      Deno.env.get('GREEN_MAX_ID_INSTANCE'),
      Deno.env.get('GREEN_MAX_API_TOKEN'),
      Deno.env.get('GREEN_MAX_CHAT_ID'),
      message
    ),
    sendTelegram(
      Deno.env.get('TELEGRAM_BOT_TOKEN'),
      Deno.env.get('TELEGRAM_CHAT_ID'),
      message
    ),
  ]);

  const active = results.filter((r): r is NonNullable<typeof r> => r !== null);
  const failed = active.filter((r) => r.errors.length > 0);
  if (failed.length > 0) {
    // Логируем только коды/статусы, без токенов и лишних ПДн
    console.error('Notification partial/full errors:', JSON.stringify(failed));
  }

  const allFailed = active.length > 0 && active.every((r) => r.sent === 0);
  return new Response(
    JSON.stringify({
      ok: !allFailed,
      channels: active.map((r) => ({ channel: r.channel, sent: r.sent, errorsCount: r.errors.length })),
    }),
    {
      status: allFailed ? 502 : 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
});
