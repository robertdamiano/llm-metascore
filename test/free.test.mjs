import assert from "node:assert/strict";
import { test } from "node:test";

import {
  bestScore,
  compareRows,
  formatContext,
  isOpenRouterFree,
  openRouterRow,
  parseZenStatus,
  scoreRows,
  zenRow,
} from "../src/free-lib.js";

const row = (slug, score) => ({ slug, score, agent: null });
const none = { coding: [], intel: [] };

test("matches an exact id before a bare name and picks the best variant", () => {
  const rows = [row("acme/nova-20261001", 30), row("acme/nova-20261001", 35), row("other/nova", 90)];
  assert.equal(bestScore(rows, "acme/nova:free").score, 35);
  assert.equal(bestScore(rows, "acme/nova:free").exact, true);
  assert.equal(bestScore(rows, "nova-free").exact, false);
});

test("does not lend a bigger sibling's score to a smaller model", () => {
  assert.equal(bestScore([row("acme/nova-pro", 50)], "nova-free"), null);
});

test("skips aliases and unscored rows", () => {
  assert.equal(isOpenRouterFree("~acme/latest:free"), false);
  assert.deepEqual(scoreRows({ data: [{ model_permaslug: "a/b", intelligence_index: null }] }, "intelligence_index"), []);
});

test("reads Zen health, and reports unknown without a feed", () => {
  const feed = { components: [{ service: "free", status: "degraded", breakdown: [{ id: "a-free", status: "degraded" }] }] };
  assert.equal(zenRow({ id: "a-free" }, parseZenStatus(feed), none).health, "bad");
  assert.equal(zenRow({ id: "a-free" }, parseZenStatus(null), none).health, "unknown");
});

test("reads Zen tool support and context, and shortens it", () => {
  const listed = { id: "a-free", limit: { context: 1048576 }, capabilities: { tools: { supported: false } } };
  assert.equal(zenRow(listed, null, none).tools, false);
  assert.equal(formatContext(zenRow(listed, null, none).context), "1M");
  assert.equal(formatContext(262144), "262K");
  assert.equal(formatContext(null), "Unknown");
});

test("marks low uptime bad and copes with missing fields", () => {
  assert.equal(openRouterRow("a/b:free", { uptime_last_30m: 50 }, none).health, "bad");
  assert.equal(openRouterRow("a/b:free", {}, none).tools, null);
  assert.equal(openRouterRow("a/b:free", undefined, none).health, "unknown");
});

test("sorts healthy models first, then by coding score", () => {
  const rows = [
    { id: "bad", health: "bad", coding: { score: 60 } },
    { id: "plain", health: "ok", coding: null },
    { id: "scored", health: "ok", coding: { score: 40 } },
  ];
  assert.deepEqual(rows.sort(compareRows).map((r) => r.id), ["scored", "plain", "bad"]);
});
