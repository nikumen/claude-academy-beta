# Claude Academy — Handoff для Claude Code

## Проект одной строкой

Интерактивный gamified курс по работе с Claude: 21 трек, 86 миссий, 16 315 XP, система уровней/бейджей, поиск, ролевые пути — всё в **одном HTML-файле**.

---

## Файлы

```
index.html              ← ЕДИНСТВЕННЫЙ файл приложения (~584 KB, 3175 строк)
404.html                ← редирект для GitHub Pages
SUMMARYACADEMY.md       ← полная таблица всех треков и миссий
CLAUDE.md               ← этот файл
deploy-github-pages.zip ← index.html + 404.html для деплоя
```

**Деплой:** GitHub Pages. Положить `index.html` + `404.html` в корень репо, включить Pages в Settings.

---

## Архитектура приложения

### Паттерн: State → Render → Bind

```
изменить S.* → render() → DOM обновлён → bindAll() → bindAll_post()
```

- `render()` — **полный** перерендер всего DOM. Вызывать при любом изменении состояния.
- `bindAll()` — привязка всех событий. Вызывается автоматически в конце `render()`.
- `bindAll_post()` — **частичная** перепривязка для динамических блоков (квизы, поиск, заметки). Вызывать после `innerHTML` замены.

> ⚠️ Никогда не делать `getElementById` до `render()` — элемент ещё не в DOM.

---

## Глобальное состояние `S`

```js
let S = {
  view: 'map',        // 'map' | 'mission' | 'profile' | 'skills' | 'glossary' | 'shared'
  trackId: null,      // строка — id текущего трека
  mIdx: 0,            // индекс миссии внутри трека
  done: {},           // { 'trackId_0': true, ... } — выполненные миссии
  xp: 0,
  badges: [],         // ['badge_id', ...]
  name: '',           // имя пользователя
  tab: 'theory',      // 'theory' | 'practice' | 'examples'
  promptTab: 0,       // активная вкладка промпта внутри миссии
  streak: 1,
  bestStreak: 1,
  notes: {},          // { 'trackId_0': 'текст' }
  search: '',
  quizAnswers: {},    // { 'trackId_0': { 0: 2 } } — индекс ответа
  showRoles: false,
  roleFilter: null,   // 'dev' | 'mkt' | 'ana' | 'mgr' | null
  diffFilter: ''      // '' | 'easy' | 'med' | 'medium' | 'hard' | 'exp'
}
```

Сохранение: `save()` → `localStorage`. Загрузка: `load()` при старте.

---

## Ключевые переменные и функции

### Данные

| Переменная | Описание |
|---|---|
| `TRACKS` | Object с 21 треком |
| `CHAPTERS` | Array из 6 глав (группируют треки по сложности) |
| `ROLES` | Array из 4 ролей (dev/mkt/ana/mgr) |
| `QUIZZES` | Object, ключ `'trackId_mIdx'` |
| `BADGES` | Array бейджей |
| `LVL` | Array из 8 уровней `{n, min}` |
| `GLOSSARY` | Array терминов |
| `SKILLS` / `PLUGINS` | Каталоги |

### Хелперы

```js
gT(trackId)      // → объект трека
gM(tid, mi)      // → объект миссии
isDone(tid, mi)  // → bool
tDone(tid)       // → все миссии трека выполнены?
totDone()        // → число выполненных
totM()           // → общее число миссий
esc(str)         // → HTML-escape
getLvl()         // → {n, min} текущий уровень
lvlPct()         // → % до следующего уровня
```

### Рендер миссии

```
renderMission(tid, mi)
  ├── rTheory(m)    — HTML теории
  ├── rPractice(m)  — шаги практики + промпты
  └── rExample(m)   — примеры
```

---

## Структура данных миссии (строгий формат)

```js
{
  t: 'Название',          // ← ОБЯЗАТЕЛЬНО t:, не title:
  xp: 200,
  readMin: 5,
  theory: `<h3>...</h3>`, // HTML
  prompts: [              // ← ОБЯЗАТЕЛЬНО [{l,p}], не ['строка']
    { l: 'Метка', p: `Текст промпта` }
  ],
  steps: [                // ← ОБЯЗАТЕЛЬНО [{s}], не ['строка']
    { s: 'Шаг практики' }
  ],
  tips: ['Совет 1', 'Совет 2', 'Совет 3']
}
```

**Частые ошибки — сразу проверять:**

```bash
grep -n "title:'" index.html | grep -v "TRACKS\|,title:\|n:'"  # старый формат
grep -n "practice:'" index.html                                  # старый ключ
grep -n "steps:\['" index.html                                   # строки вместо {s}
```

---

## Структура трека

```js
trackKey: {
  id: 'trackKey',
  title: 'Название',
  icon: '🔧',
  color: '#HEX',
  desc: 'Описание',
  diff: 'easy' | 'med' | 'medium' | 'hard' | 'exp',
  missions: [ /* массив объектов миссий */ ]
}
```

Закрытие трека в объекте TRACKS:
```js
  tips: ['...', '...', '...']  }   // закрыть миссию
  ]                                  // закрыть missions:[
},                                   // закрыть трек
nextTrack: { ...
```

> ⚠️ Типичная ошибка при редактировании данных — пропущенный `}` после `tips:[...]` или `]` после последней миссии. Всегда проверять синтаксис после правок:
> ```bash
> python3 -c "import re; f=open('index.html').read(); js=''.join(re.findall(r'<script[^>]*>(.*?)</script>',f,re.DOTALL)); open('/tmp/c.js','w').write(js)"
> node --check /tmp/c.js
> ```

---

## Контент (текущее состояние)

| Уровень | Треки |
|---|---|
| 🟢 easy | 🛠 Установка, 🌱 Первые шаги, 🧠 Промпт-инжиниринг, 📣 Маркетинг |
| 🟡 medium | 🗂 Second Brain, 📱 Соцсети, 🌐 Контент & Сайты, 🔷 4D AI Fluency, 🔧 Tool Use |
| 🔴 hard | 🔬 Бизнес-ресёрч, 🧩 Система памяти, ⚙️ Операции, 🧠 Extended Thinking |
| ⚫ exp | 📊 Аналитика рынка, 💻 Claude Code, 🤖 AI Stack, 📈 AI Trading Bot, 🤖 Субагенты, ⚡ Prompt Caching, 🎯 Agent Skills, 🪙 Token Efficiency |

**Итого:** 21 трек · 86 миссий · 16 315 XP · ~7ч 25мин

**Роли:** 👩‍💻 Разработчик, 📣 Маркетолог, 📊 Аналитик, 🏢 Менеджер

---

## Исправленные баги (не трогать)

| Что | Как починено |
|---|---|
| Квиз не реагировал на клики | Добавлен полный bind в `bindAll_post()` |
| Клик по результату поиска не открывал миссию | Event delegation через `e.target.closest('[data-stid]')` на `#srchResultsSlot` |
| Пути по ролям не работали | `role-card` click теперь ставит `S.roleFilter` и вызывает `render()` |
| Кнопки уровня сложности не работали | chip click теперь ставит `S.diffFilter` и вызывает `render()` |
| Карта не фильтровалась | `renderMap` читает `roleObj.tracks` и `TRACKS[tid].diff===S.diffFilter` |

---

## Приоритетный backlog

### Высокий приоритет
- [ ] **Квизы** — добавить к 85 оставшимся миссиям (сейчас 1 трек)
- [ ] **Трек `setup`** — `setupPrompts` секция обрывается, дописать
- [ ] **Deep link** — `?t=trackId&m=mIdx` для ссылки на конкретную миссию

### Средний приоритет
- [ ] Экспорт/импорт прогресса (JSON backup)
- [ ] Поиск по тексту теории, не только по названию
- [ ] PWA: `manifest.json` + service worker (офлайн)
- [ ] Прогресс-бар внутри трека

### Низкий приоритет
- [ ] Тёмная/светлая тема
- [ ] Google Analytics / Plausible
- [ ] Custom domain (CNAME)
- [ ] Ленивый рендеринг карты

---

## Быстрые команды

```bash
# Проверка JS синтаксиса
python3 -c "
import re
c=open('index.html').read()
js=''.join(re.findall(r'<script[^>]*>(.*?)</script>',c,re.DOTALL))
open('/tmp/c.js','w').write(js)
" && node --check /tmp/c.js && echo OK

# Статистика миссий
python3 -c "
import re
c=open('index.html').read()
ms=re.findall(r\"{t:'([^']+)',xp:(\d+)\",c)
print(f'{len(ms)} missions, {sum(int(x) for _,x in ms)} XP')
"

# Найти миссии с неправильным форматом
grep -n "practice:'\|steps:\['\|title:'" index.html | grep -v "id:\|,title:\|n:'"
```

---

## v3 — Council Review правки (доп. модуль)

Всё новое — **аддитивный модуль** в конце `<script>` (мутирует `TRACKS/CHAPTERS/QUIZZES`, патчит `render()`/`save()`). Базовый код не трогали, кроме: блок CSS перед `</style>`, одна строка в `renderMap` (`ch.always`), линк манифеста в `<head>`, динамические счётчики вместо «21 трек».

**Итого теперь:** 24 трека · 98 миссий · 7 глав. Глобальный объект `CFG` (вверху модуля) включает backend-фичи — пустой = чистый локальный режим.

### Новые файлы (рядом с index.html)
```
manifest.json     PWA-манифест (П2)
sw.js             service worker — офлайн + установка (П2)
icon.svg          иконка приложения
content-sync.mjs  генератор content.json через Agent SDK (П5)
content.json      (опц.) живой контент-фид; создаётся content-sync.mjs
```

### П1 Оптимизация
- Обёртка `render()` сохраняет scrollTop и фокус/каретку при одинаковом view (нет мигания при квизах/заметках/toggle).
- Тёмная тема: `html[data-theme=dark]` переопределяет токены; FAB 🌙/☀️; ключ `ca_theme`.
- A11y: `:focus-visible` ring; контраст `locked` поднят (.55 + grayscale); `aria-label` у FAB/инпутов.
- Deep-link: `?t=trackId&m=mIdx` читается при старте и пишется в URL при открытии миссии.

### П3 Аккаунт/синк (Supabase) — `CFG.SUPABASE_URL` + `CFG.SUPABASE_ANON`
Local-first: `localStorage` = кэш, облако = бэкап. Вход magic-link / Google / Apple. При входе `caMerge()` сливает локальное и облачное (xp=max, done/badges/notes — объединение). `save()` дебаунс-пушит в облако.
```sql
-- Supabase: таблица + RLS
create table progress (
  user_id uuid primary key references auth.users on delete cascade,
  state jsonb not null default '{}',
  updated_at timestamptz default now()
);
alter table progress enable row level security;
create policy "own" on progress for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
```
OAuth Google/Apple включается в Supabase → Authentication → Providers.

### П4 Монетизация — `CFG.STRIPE_LINK`, `CFG.PROMO`, `CFG.PRICE`
`S.pro` (ключ `ca_pro`, плюс `is_pro`/`pro` из облака). PRO-треки (`tr.pro=true`) перехватываются click-листенером в фазе capture → `openPaywall()`. Оплата: Stripe Payment Link (web) / нативный IAP (Capacitor). Промо-код мгновенно открывает PRO (демо/партнёры). Freemium-грань: глава 7 + при желании hard/exp.

### П5 Авто-апдейт контента — `CFG.CONTENT_URL`
Приложение тянет `content.json` `{version,tracks,quizzes,chapters}`, при новой версии подмешивает и показывает «🆕 Контент обновлён». Генерация — `content-sync.mjs` (Agent SDK, prompt caching, модель `claude-opus-4-8`): мониторит changelog/docs Claude → пишет content.json → commit/PR. Расписание: Claude Code `/schedule` (weekly) или GitHub Actions cron `0 9 * * 1`.

### П6 Глубокие PRO-курсы (Глава 7)
`agents` (AI Agents: agent loop · MCP · Agent SDK · мульти-агенты/eval), `webdesign` (токены · типографика · композиция · A11y/motion), `appbuild` (MVP · стек/local-first · auth+монетизация · PWA→сторы/ASO). По 4 миссии + квизы. Помечены `pro:true`; глава `always:true` (без последовательной блокировки).

### П2 Приложение (последним) — PWA → Capacitor
`manifest.json` + `sw.js` → устанавливаемое офлайн-приложение уже сейчас (iOS Safari «На экран Домой», Android — баннер установки).
**В сторы (один codebase):**
```bash
npm i -D @capacitor/cli && npx cap init "Claude Academy" ai.claude.academy
# webDir = папка с index.html; npx cap add ios / android; npx cap copy; npx cap open ios
```
IAP в сторах — через `@capacitor/in-app-purchase` или RevenueCat (Stripe в нативе запрещён для цифрового контента).

### Проверка после правок
```bash
python3 -c "import re;c=open('index.html').read();open('/tmp/c.js','w').write(''.join(re.findall(r'<script[^>]*>(.*?)</script>',c,re.DOTALL)))" && node --check /tmp/c.js && echo OK
```
