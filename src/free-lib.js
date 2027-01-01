// Shared by the build (Node) and the free models page (browser).
export const norm = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
export const stem = (id) => norm(id.split("/").pop().replace(/(:|-)free$/, ""));
const undated = (slug) => slug.replace(/-\d{8}$/, "");

export const isZenFree = (id) => id.endsWith("-free") || id === "big-pickle";
// "~" ids are "latest" aliases with no endpoints of their own
export const isOpenRouterFree = (id) => id.endsWith(":free") && !id.startsWith("~");

export function scoreRows(response, key) {
  return (response?.data ?? [])
    .filter((row) => typeof row.model_permaslug === "string" && Number.isFinite(row[key]))
    .map((row) => ({ slug: row.model_permaslug, score: row[key], agent: row.coding_agent_name ?? null }));
}

// Exact id first, then model name alone. No substring matching.
export function bestScore(rows, id) {
  let hits = rows.filter((row) => undated(row.slug) === id.split(":")[0]);
  const exact = hits.length > 0;
  if (!exact) hits = rows.filter((row) => norm(undated(row.slug).split("/").pop()) === stem(id));
  if (!hits.length) return null;
  return { ...hits.reduce((best, row) => (row.score > best.score ? row : best)), exact };
}

export function parseZenStatus(response) {
  const free = response?.components?.find((component) => component.service === "free");
  if (!free) return null;
  return {
    status: free.status,
    models: (free.breakdown ?? []).map((model) => ({
      id: model.id,
      status: model.status,
      ttft: model.speed?.ttft ?? null,
      tps: model.speed?.tps ?? null,
    })),
  };
}

const withScores = (id, scores) => ({ coding: bestScore(scores.coding, id), intel: bestScore(scores.intel, id) });

export function zenRow(listed, zenStatus, scores) {
  const { id } = listed;
  const model = zenStatus?.models.find((entry) => entry.id === id);
  return {
    id,
    health: !model ? "unknown" : model.status === "operational" ? "ok" : "bad",
    ttft: model?.ttft ?? null,
    tps: model?.tps ?? null,
    context: listed.limit?.context ?? null,
    tools: listed.capabilities?.tools?.supported ?? null,
    ...withScores(id, scores),
  };
}

export function openRouterRow(id, endpoint, scores) {
  const uptime = ["uptime_last_5m", "uptime_last_30m", "uptime_last_1d"].map((key) => endpoint?.[key] ?? null);
  const low = uptime.slice(0, 2).some((value) => value !== null && value < 90);
  return {
    id,
    health: !endpoint ? "unknown" : low ? "bad" : "ok",
    uptime,
    context: endpoint?.context_length ?? null,
    tools: endpoint?.supported_parameters?.includes("tools") ?? null,
    ...withScores(id, scores),
  };
}

export function formatContext(tokens) {
  if (!tokens) return "Unknown";
  return tokens >= 1e6 ? `${Math.round(tokens / 1e5) / 10}M` : `${Math.round(tokens / 1e3)}K`;
}

const HEALTH_ORDER = { ok: 0, unknown: 1, bad: 2 };

// Healthy first, then coding agent score, intelligence, and speed or uptime.
export function compareRows(a, b) {
  return (
    HEALTH_ORDER[a.health] - HEALTH_ORDER[b.health] ||
    (b.coding?.score ?? -1) - (a.coding?.score ?? -1) ||
    (b.intel?.score ?? -1) - (a.intel?.score ?? -1) ||
    (a.ttft ?? Infinity) - (b.ttft ?? Infinity) ||
    (b.uptime?.[0] ?? -1) - (a.uptime?.[0] ?? -1)
  );
}
