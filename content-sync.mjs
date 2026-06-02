#!/usr/bin/env node
/**
 * Claude Academy — Content Sync (П5: авто-апдейт вслед за изменениями в Claude)
 * ----------------------------------------------------------------------------
 * Раз в неделю (cron / Claude Code /schedule) этот скрипт:
 *   1. читает свежие изменения экосистемы Claude (changelog / release notes / docs),
 *   2. через Claude Agent SDK генерирует новые/обновлённые миссии и квизы,
 *   3. поднимает версию и пишет content.json,
 *   4. (опц.) открывает PR на ревью.
 *
 * Приложение (claude-academy-v2.html) при старте тянет CFG.CONTENT_URL,
 * сравнивает version и подмешивает обновления в TRACKS/QUIZZES/CHAPTERS,
 * показывая бейдж «🆕 Контент обновлён».
 *
 * Запуск:  ANTHROPIC_API_KEY=... node content-sync.mjs
 * Расписание (Claude Code):  /schedule  →  weekly  →  node content-sync.mjs
 * Или GitHub Actions: cron '0 9 * * 1' + commit content.json.
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-4-8"; // самая способная модель для генерации контента
const OUT = "content.json";
const SOURCES = [
  "https://docs.anthropic.com/en/release-notes/overview",
  "https://docs.anthropic.com/en/docs/agents-and-tools/mcp",
  "https://www.anthropic.com/news",
];

const client = new Anthropic(); // берёт ANTHROPIC_API_KEY из env

// Текущая версия контента, чтобы не дублировать уже покрытое
const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : { version: "", covered: [] };

const SYSTEM = `Ты — контент-инженер образовательного продукта Claude Academy (RU).
Формат миссии строго: {t, xp, readMin, theory(HTML), prompts:[{l,p}], steps:[{s}], tips:[...]}.
Квиз: ключ 'trackId_mIdx' → [{q, o:[...], a:index}].
Пиши на русском, дружелюбно, для новичков, но технически точно. Без воды.`;

const userPrompt = `Источники изменений Claude (на сегодня): ${SOURCES.join(", ")}.
Уже покрыто ранее: ${JSON.stringify(prev.covered)}.

Задача: найди НОВЫЕ возможности/модели/инструменты Claude, которых ещё нет в курсе,
и верни строго JSON вида:
{
  "version": "YYYY-MM-DD",
  "covered": ["...краткие ярлыки новых тем..."],
  "tracks": { "<trackId>": { ...полный объект трека или новые missions... } },
  "quizzes": { "<trackId_mIdx>": [ ... ] },
  "chapters": [ { "n": "...", "col": "#HEX", "diff": "exp", "dl": "⭐ PRO", "tracks": ["..."], "always": true } ]
}
Если ничего принципиально нового нет — верни {"version":"${prev.version}","noop":true}.
Только JSON, без markdown-обёртки.`;

const res = await client.messages.create({
  model: MODEL,
  max_tokens: 8000,
  system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }], // prompt caching
  messages: [{ role: "user", content: userPrompt }],
});

const text = res.content.find((b) => b.type === "text")?.text ?? "{}";
let data;
try {
  data = JSON.parse(text.replace(/^```json\s*|\s*```$/g, ""));
} catch (e) {
  console.error("Не удалось распарсить ответ модели:\n", text);
  process.exit(1);
}

if (data.noop) {
  console.log("Новых изменений нет — content.json не обновлён.");
  process.exit(0);
}

data.version ||= new Date().toISOString().slice(0, 10);
data.covered = Array.from(new Set([...(prev.covered || []), ...(data.covered || [])]));
writeFileSync(OUT, JSON.stringify(data, null, 2));
console.log(`✅ ${OUT} обновлён → version ${data.version}`);
console.log(`   Новые темы: ${(data.covered || []).slice(-5).join(", ")}`);
// CI-шаг далее: git commit content.json && git push  (приложение подхватит автоматически)
