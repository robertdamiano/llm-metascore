import assert from "node:assert/strict";
import { test } from "node:test";

import { LISTS, parseRows, renderPage } from "../src/render.mjs";

const [intelligence, coding] = LISTS;

const response = (key, extra = {}) => ({
  data: Array.from({ length: 20 }, (_, i) => ({ display_name: `Model ${i} (Max)`, [key]: i, ...extra })),
});

test("sorts by score and splits the variant from the name", () => {
  const rows = parseRows(response("intelligence_index"), intelligence);
  assert.deepEqual(rows[0], { name: "Model 19", variant: "Max", agent: null, score: 19 });
});

test("shows the agent only on the coding list", () => {
  const agent = { coding_agent_name: "Claude Code" };
  assert.equal(parseRows(response("coding_agent_index", agent), coding)[0].agent, "Claude Code");
  assert.equal(parseRows(response("intelligence_index", agent), intelligence)[0].agent, null);
});

test("rejects a short or malformed response", () => {
  assert.throws(() => parseRows({ data: [] }, intelligence), /got 0/);
  assert.throws(() => parseRows({ error: "nope" }, coding), /got 0/);
});

test("escapes text from the API", () => {
  const rows = [{ name: "<script>", variant: '"x"', agent: null, score: 1 }];
  const html = renderPage({ lists: [{ ...intelligence, rows }], asOf: "2026-12-28T12:00:00Z" });
  assert.ok(html.includes("&lt;script&gt;") && html.includes("&quot;x&quot;"));
  assert.ok(!html.includes("<script>"));
});
