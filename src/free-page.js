import { compareRows, formatContext, isOpenRouterFree, isZenFree, openRouterRow, zenRow } from "./free-lib.js";

const $ = (selector) => document.querySelector(selector);

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

// API text only ever goes in through textContent.
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const HEALTH_LABEL = { ok: "OK", bad: "BAD", unknown: "?" };

function scoreText(label, score) {
  if (!score) return null;
  const agent = label === "Coding" && score.agent ? ` in ${score.agent}` : "";
  return `${label} ${Math.round(score.score)}${agent}${score.exact ? "" : "*"}`;
}

function health(row) {
  if (!row.uptime) {
    return row.ttft === null ? "No status data" : `First token ${row.ttft} ms, ${row.tps ?? "?"} tokens/s`;
  }
  const spans = ["5 min", "30 min", "1 day"];
  const uptime = row.uptime.map((value, i) => `${value === null ? "n/a" : `${Math.round(value)}%`} (${spans[i]})`);
  return `Uptime ${uptime.join(", ")}`;
}

function detail(row) {
  const tools = row.tools === null ? "Tools unknown" : row.tools ? "Tools" : "No tools";
  return `${health(row)} · ${formatContext(row.context)} context · ${tools}`;
}

function renderRow(row) {
  const item = element("li");
  item.dataset.health = row.health;
  item.dataset.tools = String(row.tools);
  const body = element("span", "model", row.id);
  const scores = [scoreText("Coding", row.coding), scoreText("Intelligence", row.intel)].filter(Boolean);
  body.append(element("small", "", detail(row)), element("small", "", scores.join(" · ") || "No score"));
  item.append(element("span", `health ${row.health}`, HEALTH_LABEL[row.health]), body);
  return item;
}

function show(list, note, rows, message) {
  $(list).replaceChildren(...rows.sort(compareRows).map(renderRow));
  $(note).textContent = message;
}

function age(time) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(time)) / 60_000));
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min ago`;
}

async function loadZen({ checkedAt, zenStatus, scores }) {
  try {
    const models = (await getJson("https://opencode.ai/zen/v1/models")).data;
    const checked = `${new Date(checkedAt).toLocaleString()} (${age(checkedAt)})`;
    const message = zenStatus
      ? `Status feed ${zenStatus.status}, checked ${checked}`
      : `Status feed could not be read at ${checked}`;
    const rows = models.filter((model) => isZenFree(model.id)).map((model) => zenRow(model, zenStatus, scores));
    show("#zen", "#zen-note", rows, message);
  } catch (error) {
    $("#zen-note").textContent = `Zen model list failed: ${error.message}`;
  }
}

async function loadOpenRouter({ scores }) {
  try {
    const ids = (await getJson("https://openrouter.ai/api/v1/models")).data.map((model) => model.id);
    const rows = await Promise.all(
      ids.filter(isOpenRouterFree).map(async (id) => {
        const endpoints = await getJson(`https://openrouter.ai/api/v1/models/${id}/endpoints`).catch(() => null);
        return openRouterRow(id, endpoints?.data?.endpoints?.[0], scores);
      }),
    );
    show("#openrouter", "#openrouter-note", rows, `Live, loaded ${new Date().toLocaleTimeString()}`);
  } catch (error) {
    $("#openrouter-note").textContent = `OpenRouter model list failed: ${error.message}`;
  }
}

try {
  const data = await getJson("free-data.json");
  loadZen(data);
  loadOpenRouter(data);
} catch (error) {
  for (const note of ["#zen-note", "#openrouter-note"]) $(note).textContent = `Page data failed: ${error.message}`;
}
