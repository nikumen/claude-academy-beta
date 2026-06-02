# Claude Academy v3 — go-live по порядку

Всё в `CFG` (вверху аддитивного модуля в `index.html`). Пусто = чистый локальный режим.
Включай по одному пункту — каждый независим.

---

## п1 — Оптимизация · ✅ уже включено
Тёмная тема, A11y, сохранение скролла/фокуса, deep-link работают из коробки. Делать ничего не нужно.

---

## п3 — Аккаунт и синхронизация (Supabase) · нужен 1 шаг от тебя
1. Создай проект на https://supabase.com → **Project Settings → API**: скопируй `Project URL` и `anon public` ключ.
2. **SQL Editor** → выполни:
   ```sql
   create table progress (
     user_id uuid primary key references auth.users on delete cascade,
     state jsonb not null default '{}',
     updated_at timestamptz default now()
   );
   alter table progress enable row level security;
   create policy "own" on progress for all
     using (auth.uid() = user_id) with check (auth.uid() = user_id);
   ```
3. **Authentication → Providers** → включи Email, Google, Apple (для сторов).
4. В `index.html`, объект `CFG`:
   ```js
   SUPABASE_URL:'https://ТВОЙ.supabase.co',
   SUPABASE_ANON:'ТВОЙ_anon_ключ',
   ```
→ FAB 👤 показывает вход; прогресс синхронизируется между устройствами.

---

## п4 — Монетизация (Stripe) · нужен 1 шаг от тебя
1. https://dashboard.stripe.com → **Payment Links** → создай ссылку на подписку ($5/мес или $39/год).
2. В `CFG`:
   ```js
   STRIPE_LINK:'https://buy.stripe.com/ТВОЯ_ссылка',
   PRICE:'$39 / год · $5 / мес',
   ```
3. Промо-код для партнёров/демо — `CFG.PROMO` (по умолчанию `CLAUDE2026`).
> Веб = Stripe. В сторах (Capacitor) обязателен нативный IAP (RevenueCat / `@capacitor/in-app-purchase`) — Stripe за цифровой контент Apple/Google запретят.
> Связь PRO с оплатой: после успешной оплаты ставь в БД `progress.state.pro=true` (Stripe webhook → Supabase Edge Function) — приложение подхватит при синке.

---

## п5 — Авто-апдейт контента · автоматизировано
1. В репозитории: **Settings → Secrets → Actions** → добавь `ANTHROPIC_API_KEY`.
2. Готовый воркфлоу `.github/workflows/content-sync.yml` запускается еженедельно (и вручную) → `content-sync.mjs` пишет `content.json` → коммит.
3. В `CFG`:
   ```js
   CONTENT_URL:'https://ТВОЙ-домен/content.json',
   ```
→ приложение подхватывает новый контент и показывает «🆕 Контент обновлён».
Локальный прогон: `ANTHROPIC_API_KEY=... npm run content:sync`.

---

## п6 — Глубокие курсы · ✅ уже в продукте
Глава 7 PRO (AI Agents · Web/UX-UI · App Building) уже на карте, под paywall п4.

---

## п2 — Приложение iOS/Android (последним)
**Сейчас (PWA, 0 усилий):** открой сайт в Safari/Chrome → «Добавить на экран Домой». Офлайн уже работает (`sw.js`).
**В сторы (Capacitor, один codebase):**
```bash
npm install
npx cap add ios        # и/или: npx cap add android
npx cap copy
npx cap open ios       # сборка/подпись в Xcode → App Store
```
`capacitor.config.json` уже настроен (`webDir:"."`, appId `ai.claude.academy`).
Дальше: иконки/сплеши (`@capacitor/assets`), IAP, push (`@capacitor/push-notifications`), ASO.

---

### Деплой статики (для всех backend-пунктов)
GitHub Pages: переименуй `claude-academy-v2.html` → `index.html`, положи рядом `manifest.json`, `sw.js`, `icon.svg`, `content.json`. Включи Pages. (HTTPS обязателен для service worker и OAuth.)
