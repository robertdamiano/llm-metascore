import { copyFile, mkdir, writeFile } from "node:fs/promises";

import { parseZenStatus, scoreRows } from "./free-lib.js";
import { LISTS, parseRows, renderFreePage, renderPage } from "./render.mjs";

const apiKey = process.env.OPENROUTER_API_KEY;
if (!apiKey) throw new Error("OPENROUTER_API_KEY is not set");

async function fetchJson(url, headers = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      return await response.json();
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

const fetchList = (task) =>
  fetchJson(`https://openrouter.ai/api/v1/benchmarks?source=artificial-analysis&task_type=${task}`, {
    Authorization: `Bearer ${apiKey}`,
  });

const responses = await Promise.all(LISTS.map((list) => fetchList(list.task)));
const lists = LISTS.map((list, i) => ({ ...list, rows: parseRows(responses[i], list) }));

await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", renderPage({ lists, asOf: responses[0].meta.as_of }));
// The status feed has no CORS headers, so it is captured here. Its failure must not stop the deploy.
const status = await fetchJson("https://status.opencode.ai/api/status").catch((error) => {
  console.warn(`Zen status skipped: ${error.message}`);
  return null;
});
const scoresFor = (id) => scoreRows(responses[LISTS.findIndex((list) => list.id === id)], LISTS.find((list) => list.id === id).key);
const freeData = {
  checkedAt: new Date().toISOString(),
  zenStatus: parseZenStatus(status),
  scores: { coding: scoresFor("coding"), intel: scoresFor("intelligence") },
};
await writeFile("dist/free-data.json", JSON.stringify(freeData));
await writeFile("dist/free.html", renderFreePage());
for (const file of ["free-lib.js", "free-page.js"]) await copyFile(new URL(file, import.meta.url), `dist/${file}`);

console.log(lists.map((list) => `${list.label}: ${list.rows.length}`).join(", "));
