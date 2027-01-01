export const LISTS = [
  {
    id: "intelligence",
    label: "Intelligence",
    task: "intelligence",
    key: "intelligence_index",
    url: "https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index",
  },
  {
    id: "coding",
    label: "Coding Agent",
    task: "coding-agent",
    key: "coding_agent_index",
    url: "https://artificialanalysis.ai/agents/coding-agents",
  },
];

// A short response means something broke upstream; failing keeps the last good page live.
const MIN_ROWS = 20;

export function parseRows(response, list) {
  const rows = (response?.data ?? [])
    .filter((row) => typeof row.display_name === "string" && Number.isFinite(row[list.key]))
    .map((row) => {
      const match = row.display_name.match(/^(.*?)\s*\((.*)\)$/);
      return {
        name: match?.[1] ?? row.display_name,
        variant: match?.[2] ?? null,
        agent: list.id === "coding" ? (row.coding_agent_name ?? null) : null,
        score: row[list.key],
      };
    })
    .sort((a, b) => b.score - a.score);

  if (rows.length < MIN_ROWS) {
    throw new Error(`Expected at least ${MIN_ROWS} ${list.label} rows, got ${rows.length}`);
  }
  return rows;
}

const BASE_STYLE = `:root { --bg: #fafaf9; --card: #fff; --text: #0c0a09; --muted: #6b6560; --line: #e7e5e4; --accent: #2563eb; }
@media (prefers-color-scheme: dark) {
  :root { --bg: #0b0b0c; --card: #161514; --text: #f5f5f4; --muted: #a8a29e; --line: #2a2826; --accent: #3b82f6; }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.4 system-ui, sans-serif; }
main { max-width: 40rem; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
h1 { margin: 0; font-size: 1.6rem; }
a { color: var(--accent); }
.muted, small, footer, .position { color: var(--muted); }`;

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ENTITIES[char]);

function renderRow(row, index) {
  const detail = [row.agent, row.variant].filter(Boolean).join(" · ");
  return `<li><span class="position">${index + 1}</span><span class="model">${escapeHtml(row.name)}${
    detail ? `<small>${escapeHtml(detail)}</small>` : ""
  }</span><span class="score">${escapeHtml(row.score)}</span></li>`;
}

export function renderPage({ lists, asOf }) {
  const updated = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(asOf));

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>LLM Metascore</title>
<style>
${BASE_STYLE}
input { position: absolute; opacity: 0; }
nav { position: sticky; top: 0; display: flex; gap: .5rem; padding: .75rem 0; background: var(--bg); }
label { flex: 1; padding: .6rem; text-align: center; border: 1px solid var(--line); border-radius: .6rem; cursor: pointer; }
${lists.map(({ id }) => `#${id}:checked ~ nav label[for=${id}]`).join(", ")} { background: var(--accent); border-color: var(--accent); color: #fff; }
${lists.map(({ id }) => `#${id}:focus-visible ~ nav label[for=${id}]`).join(", ")} { outline: 2px solid var(--text); }
section { display: none; }
${lists.map(({ id }) => `#${id}:checked ~ section.${id}`).join(", ")} { display: block; }
ol { list-style: none; margin: 0; padding: 0; background: var(--card); border: 1px solid var(--line); border-radius: .75rem; }
li { display: flex; align-items: center; gap: .75rem; padding: .6rem .9rem; }
li + li { border-top: 1px solid var(--line); }
.position { width: 1.75rem; font-variant-numeric: tabular-nums; }
.model { flex: 1; min-width: 0; }
small { display: block; font-size: .8rem; }
.score { font-weight: 700; font-variant-numeric: tabular-nums; }
footer { margin-top: 1.5rem; font-size: .85rem; }
</style>
</head>
<body>
<main>
<h1>LLM Metascore</h1>
<p class="muted">Updated ${escapeHtml(updated)} · <a href="free">Free models</a></p>
${lists.map(({ id }, i) => `<input type="radio" name="list" id="${id}"${i === 0 ? " checked" : ""}>`).join("\n")}
<nav>${lists.map(({ id, label }) => `<label for="${id}">${label}</label>`).join("")}</nav>
${lists
  .map(
    ({ id, label, url, rows }) => `<section class="${id}" aria-label="${label} Index">
<ol>
${rows.map(renderRow).join("\n")}
</ol>
<p><a href="${url}">${label} Index on Artificial Analysis</a> (lists more entries)</p>
</section>`,
  )
  .join("\n")}
<footer>Source: <a href="https://artificialanalysis.ai">Artificial Analysis</a> via <a href="https://openrouter.ai/rankings">OpenRouter</a>.</footer>
</main>
</body>
</html>
`;
}

export function renderFreePage() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Free models | LLM Metascore</title>
<style>
${BASE_STYLE}
h2 { margin: 1.5rem 0 .25rem; font-size: 1.15rem; }
h2 + p { margin: 0 0 .5rem; font-size: .85rem; }
.filters { display: flex; gap: 1.25rem; margin: 1rem 0 0; }
ol { list-style: none; margin: 0; padding: 0; background: var(--card); border: 1px solid var(--line); border-radius: .75rem; }
ol:empty { display: none; }
li { display: flex; gap: .75rem; padding: .6rem .9rem; }
li + li { border-top: 1px solid var(--line); }
.health { width: 2.25rem; font-weight: 700; font-size: .8rem; padding-top: .15rem; }
.ok { color: #16a34a; }
.bad { color: #dc2626; }
.unknown { color: var(--muted); }
.model { flex: 1; min-width: 0; overflow-wrap: anywhere; }
small { display: block; font-size: .8rem; }
body:has(#healthy:checked) li:not([data-health=ok]) { display: none; }
body:has(#tools:checked) li[data-tools=false] { display: none; }
footer { margin-top: 1.5rem; font-size: .85rem; }
</style>
</head>
<body>
<main>
<h1>Free models</h1>
<p class="muted"><a href="./">Back to rankings</a></p>
<p class="filters"><label><input type="checkbox" id="healthy"> Healthy only</label><label><input type="checkbox" id="tools"> Hide models without tools</label></p>
<h2>OpenCode Zen</h2>
<p class="muted" id="zen-note">Loading...</p>
<ol id="zen"></ol>
<h2>OpenRouter</h2>
<p class="muted" id="openrouter-note">Loading...</p>
<ol id="openrouter"></ol>
<footer>
<p>* Score matched by model name only, so it may belong to a different model.</p>
<p>Scores: <a href="https://artificialanalysis.ai">Artificial Analysis</a> via <a href="https://openrouter.ai/rankings">OpenRouter</a>. Health: <a href="https://status.opencode.ai">OpenCode status</a> and OpenRouter model data (<a href="https://status.openrouter.ai">platform status</a>).</p>
</footer>
</main>
<script type="module" src="free-page.js"></script>
</body>
</html>
`;
}
