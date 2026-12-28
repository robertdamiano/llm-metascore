import { mkdir, writeFile } from "node:fs/promises";

import { LISTS, parseRows, renderPage } from "./render.mjs";

const apiKey = process.env.OPENROUTER_API_KEY;
if (!apiKey) throw new Error("OPENROUTER_API_KEY is not set");

async function fetchList(task) {
  const url = `https://openrouter.ai/api/v1/benchmarks?source=artificial-analysis&task_type=${task}`;

  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${task}`);
      return await response.json();
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

const responses = await Promise.all(LISTS.map((list) => fetchList(list.task)));
const lists = LISTS.map((list, i) => ({ ...list, rows: parseRows(responses[i], list) }));

await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", renderPage({ lists, asOf: responses[0].meta.as_of }));
console.log(lists.map((list) => `${list.label}: ${list.rows.length}`).join(", "));
