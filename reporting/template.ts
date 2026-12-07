import type { ApiCallEvent, AssertionRow, ReportEvent } from "./recorder";
import type { ReportModel, StepNode, TestEntry, TestStatus } from "./model";

/**
 * Renders the ReportModel as one self-contained HTML page (CSS + JS inline).
 */
export function renderReport(model: ReportModel): string {
  const tests = [...model.tests].sort((a, b) => a.location.localeCompare(b.location));
  const count = (status: TestStatus) => tests.filter((t) => t.status === status).length;
  const totals = {
    total: tests.length,
    passed: count("passed"),
    failed: count("failed"),
    flaky: count("flaky"),
    skipped: count("skipped"),
  };
  const executed = totals.total - totals.skipped;
  const passRate = executed ? Math.round(((totals.passed + totals.flaky) / executed) * 100) : 0;
  const wallMs = model.finishedAt.getTime() - model.startedAt.getTime();

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(model.title)}</title>
<style>${CSS}</style>
</head>
<body>
<div class="container">
  <header class="top">
    <div>
      <h1>${esc(model.title)}</h1>
      <div class="meta">
        Platform: <strong>${esc(model.platforms.join(", ").toUpperCase())}</strong> ·
        Environment: <strong>${esc(model.environment)}</strong> ·
        Workers: <strong>${model.workers}</strong> ·
        Run start: ${esc(model.startedAt.toLocaleString())} ·
        Generated: ${esc(model.finishedAt.toLocaleString())}
      </div>
    </div>
    <button class="theme-toggle" onclick="document.body.classList.toggle('dark')" title="Toggle dark mode">🌓</button>
  </header>

  <section class="summary">
    ${statCard("Total", totals.total, "total")}
    ${statCard("Passed", totals.passed, "passed")}
    ${statCard("Failed", totals.failed, "failed")}
    ${statCard("Flaky", totals.flaky, "flaky")}
    ${statCard("Skipped", totals.skipped, "skipped")}
  </section>

  <div class="progress">
    ${(["passed", "flaky", "failed", "skipped"] as TestStatus[])
      .map((s) => (totals[s] ? `<div class="seg ${s}" style="width:${(totals[s] / totals.total) * 100}%" title="${s}: ${totals[s]}"></div>` : ""))
      .join("")}
  </div>
  <p class="rate">Pass Rate: <strong>${passRate}%</strong> · Duration: <strong>${duration(wallMs)}</strong></p>

  <section class="insights">
    ${breakdownTable("By Area", groupBy(tests, (t) => t.tags.filter((tag) => tag !== "@regression")))}
    ${breakdownTable("By Type", groupBy(tests, (t) => [t.type.toUpperCase()]))}
    ${slowestTable(tests)}
  </section>

  <div class="toolbar">
    <div class="filters" data-group="status">
      ${filterButton("status", "all", `All (${totals.total})`, true)}
      ${filterButton("status", "passed", `Passed (${totals.passed})`)}
      ${filterButton("status", "failed", `Failed (${totals.failed})`)}
      ${filterButton("status", "flaky", `Flaky (${totals.flaky})`)}
      ${filterButton("status", "skipped", `Skipped (${totals.skipped})`)}
    </div>
    <div class="filters" data-group="type">
      ${filterButton("type", "all", "All types", true)}
      ${filterButton("type", "web", "🖥 Web")}
      ${filterButton("type", "api", "🌐 API")}
    </div>
    <input id="search" type="search" placeholder="Search tests, tags, URLs…">
    <button class="link-btn" onclick="setAll(true)">⬇ Expand all</button>
    <button class="link-btn" onclick="setAll(false)">⬆ Collapse all</button>
  </div>

  <main class="scenario-list">
    ${tests.map(renderTest).join("\n")}
  </main>
  <p class="empty" id="empty" hidden>No tests match the current filters.</p>
</div>
<script>${JS}</script>
</body>
</html>`;
}

/* ───────────────────────── Test card ───────────────────────── */

function renderTest(test: TestEntry): string {
  const stats = collectStats(test.root);
  const searchText = [test.title, test.location, test.project, ...test.tags, ...stats.urls].join(" ").toLowerCase();

  return `<details class="scenario ${test.status}" data-status="${test.status}" data-type="${test.type}" data-search="${esc(searchText)}" ${test.status === "failed" ? "open" : ""}>
  <summary class="scenario-header">
    <span class="badge ${test.status}">${STATUS_ICON[test.status]} ${test.status}</span>
    <span class="type-badge ${test.type}">${test.type.toUpperCase()}</span>
    <span class="scenario-name">${esc(test.title)}</span>
    ${test.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
    ${test.retries ? `<span class="retry">↻ ${test.retries} retr${test.retries > 1 ? "ies" : "y"}</span>` : ""}
    <span class="duration">${duration(test.durationMs)}</span>
  </summary>
  <div class="scenario-body">
    <div class="exec-summary">
      <span>📋 ${stats.steps} Steps</span>
      <span>⚡ ${stats.actions} Actions</span>
      <span>🌐 ${stats.apiCalls} API Calls</span>
      <span class="${stats.assertFailed ? "bad" : "good"}">✓ ${stats.assertPassed}/${stats.assertPassed + stats.assertFailed} Assertions</span>
      ${stats.pathsTotal ? `<span class="${stats.pathsMissing ? "bad" : "good"}">Paths: ${stats.pathsMissing ? `${stats.pathsMissing} missing` : "OK"}</span>` : ""}
      ${stats.valuesTotal ? `<span class="${stats.valuesFailed ? "bad" : "good"}">Values: ${stats.valuesTotal - stats.valuesFailed}/${stats.valuesTotal}</span>` : ""}
      <span class="muted">📄 ${esc(test.location)} · ${esc(test.project)}</span>
    </div>

    ${test.skipReason ? `<div class="note">⏭ Skipped: ${esc(test.skipReason)}</div>` : ""}

    ${test.errors.length ? `<div class="section"><div class="section-title">❌ Errors</div>${test.errors.map((e) => `<pre class="error">${esc(e)}</pre>`).join("")}</div>` : ""}

    ${renderTestData(test.data.testData)}

    ${test.screenshots.length || test.video ? `<div class="section"><div class="section-title">📸 Evidence</div><div class="evidence">
      ${test.screenshots.map((s) => `<a href="${s}" target="_blank"><img src="${s}" alt="screenshot"></a>`).join("")}
      ${test.video ? `<video src="${test.video}" controls></video>` : ""}
    </div></div>` : ""}

    <div class="section">
      <div class="section-title">📋 Execution Flow</div>
      ${renderTimeline(test.root, "")}
    </div>
  </div>
</details>`;
}

function renderTestData(data: Record<string, string>): string {
  const entries = Object.entries(data);
  if (!entries.length) return "";
  return `<div class="section"><div class="section-title">🧪 Test Data Used</div><div class="test-data">
    ${entries.map(([k, v]) => `<div><span class="label">${esc(k)}:</span> <span class="value">${esc(v)}</span></div>`).join("")}
  </div></div>`;
}

/* ───────────────────────── Steps & timeline ───────────────────────── */

type TimelineItem = { at: number; node?: StepNode; event?: ReportEvent };

/**
 * Renders a step's children and events in time order. Consecutive
 * assertions are merged into one table; consecutive actions into one list.
 */
function renderTimeline(node: StepNode, prefix: string): string {
  const items: TimelineItem[] = [
    ...node.children.map((n) => ({ at: n.startTime, node: n })),
    ...node.events.map((e) => ({ at: e.at, event: e })),
  ].sort((a, b) => a.at - b.at);

  const out: string[] = [];
  let stepNo = 0;
  let i = 0;
  while (i < items.length) {
    const item = items[i];

    if (item.event?.kind === "assertion") {
      const group: TimelineItem[] = [];
      while (i < items.length && items[i].event?.kind === "assertion") group.push(items[i++]);
      out.push(renderAssertionTable(group));
      continue;
    }
    if (isActivity(item)) {
      const group: StepNode[] = [];
      while (i < items.length && isActivity(items[i])) group.push(items[i++].node!);
      out.push(renderActivity(group));
      continue;
    }

    if (item.node) {
      stepNo++;
      out.push(renderStep(item.node, prefix ? `${prefix}.${stepNo}` : String(stepNo)));
    } else if (item.event?.kind === "api") {
      out.push(renderApiCall(item.event));
    } else if (item.event?.kind === "paths" || item.event?.kind === "values") {
      out.push(renderValidation(item.event.kind, item.event.baseline, item.event.rows));
    }
    i++;
  }
  return out.join("\n") || `<div class="muted small">No steps recorded.</div>`;
}

/**
 * Browser actions and plain Playwright expects, shown together in time order.
 */
function isActivity(item: TimelineItem): boolean {
  return item.node?.kind === "action" || item.node?.kind === "expect";
}

function renderStep(node: StepNode, number: string): string {
  const stats = collectStats(node);
  const failed = !!node.error || stats.assertFailed > 0 || stats.pathsMissing > 0 || stats.valuesFailed > 0;
  const keyword = node.kind === "hook" ? `<span class="keyword">Hook</span> ` : "";

  return `<details class="step ${failed ? "failed" : "passed"}" ${failed ? "open" : ""}>
  <summary class="step-header">
    <span class="step-number">${number}</span>
    <span class="step-icon">${failed ? "✗" : "✓"}</span>
    <span class="step-text">${keyword}${esc(node.title)}</span>
    <span class="step-badges">
      ${stats.apiCalls ? `<span class="mini">🌐${stats.apiCalls}</span>` : ""}
      ${stats.assertPassed ? `<span class="mini good">✓${stats.assertPassed}</span>` : ""}
      ${stats.assertFailed ? `<span class="mini bad">✗${stats.assertFailed}</span>` : ""}
      ${stats.pathsTotal ? `<span class="mini ${stats.pathsMissing ? "bad" : "good"}">paths ${stats.pathsTotal - stats.pathsMissing}/${stats.pathsTotal}</span>` : ""}
      ${stats.valuesTotal ? `<span class="mini ${stats.valuesFailed ? "bad" : "good"}">values ${stats.valuesTotal - stats.valuesFailed}/${stats.valuesTotal}</span>` : ""}
    </span>
    <span class="duration">${duration(node.durationMs)}</span>
  </summary>
  <div class="step-details">
    ${node.error ? `<pre class="error">${esc(node.error)}</pre>` : ""}
    ${renderTimeline(node, number)}
  </div>
</details>`;
}

function renderActivity(nodes: StepNode[]): string {
  const actions = nodes.filter((n) => n.kind === "action").length;
  const checks = nodes.length - actions;
  const failed = nodes.some((n) => n.error);
  const parts = [
    actions ? `⚡ ${actions} action${actions > 1 ? "s" : ""}` : "",
    checks ? `✓ ${checks} check${checks > 1 ? "s" : ""}` : "",
  ].filter(Boolean);

  return `<details class="actions" ${failed ? "open" : ""}>
  <summary>${parts.join(" · ")}${failed ? ` <span class="bad">(failed)</span>` : ""}</summary>
  <ul>${nodes
    .map((n) => {
      const icon = n.kind === "action" ? "⚡" : n.error ? "✗" : "✓";
      const cls = n.error ? "bad" : n.kind === "expect" ? "good" : "";
      return `<li class="${cls}"><span>${icon} ${esc(n.title)}</span><span class="duration">${duration(n.durationMs)}</span>${n.error ? `<pre class="error">${esc(n.error)}</pre>` : ""}</li>`;
    })
    .join("")}</ul>
</details>`;
}

/* ───────────────────────── Assertions & validation ───────────────────────── */

function renderAssertionTable(items: TimelineItem[]): string {
  const rows = items.flatMap(({ event }) =>
    event?.kind === "assertion" ? event.rows.map((r) => ({ ...r, check: event.title })) : [],
  );
  const failed = rows.filter((r) => !r.pass).length;

  return `<details class="table-box assertions" ${failed ? "open" : ""}>
  <summary><span class="box-title">📋 Assertions</span>
    <span class="box-summary">Total: ${rows.length} · <span class="good">${rows.length - failed} passed</span> · <span class="${failed ? "bad" : "muted"}">${failed} failed</span></span>
  </summary>
  <table>
    <thead><tr><th class="num">#</th><th>Check</th><th>Path</th><th>Expected</th><th>Actual</th><th class="status">Status</th></tr></thead>
    <tbody>${rows
      .map((r, i) => `<tr class="${r.pass ? "" : "row-fail"}"><td class="num">${i + 1}</td><td class="check">${esc(r.check)}</td><td class="path">${esc(r.path)}</td><td>${esc(show(r.expected))}</td><td>${esc(show(r.actual))}</td><td class="status">${passFail(r.pass)}</td></tr>`)
      .join("")}</tbody>
  </table>
</details>`;
}

function renderValidation(kind: "paths" | "values", baseline: string, rows: AssertionRow[]): string {
  const failed = rows.filter((r) => !r.pass).length;
  const isPaths = kind === "paths";
  const title = isPaths ? `🧭 Path Validation: ${baseline}` : `🎯 Value Assertion: ${baseline}`;
  const summary = isPaths
    ? `Total: ${rows.length} · <span class="good">${rows.length - failed} valid</span>${failed ? ` · <span class="bad">${failed} missing / wrong type</span>` : ""}`
    : `Total: ${rows.length} · <span class="${failed ? "bad" : "good"}">${rows.length - failed}/${rows.length} passing</span>`;

  return `<details class="table-box ${kind}" ${failed ? "open" : ""}>
  <summary><span class="box-title">${esc(title)}</span><span class="box-summary">${summary}</span></summary>
  <div class="hint">Baseline: <code>api/baselines/${esc(baseline)}.json</code></div>
  <table>
    <thead><tr><th class="num">#</th><th>Path</th>${isPaths ? "<th>Expected type</th><th>Actual type</th>" : "<th>Expected</th><th>Actual</th>"}<th class="status">Status</th></tr></thead>
    <tbody>${rows
      .map((r, i) => `<tr class="${r.pass ? "" : "row-fail"}"><td class="num">${i + 1}</td><td class="path">${esc(r.path)}</td><td>${esc(show(r.expected))}</td><td>${esc(show(r.actual))}</td><td class="status">${isPaths ? pathStatus(r) : passFail(r.pass)}</td></tr>`)
      .join("")}</tbody>
  </table>
</details>`;
}

/* ───────────────────────── API call card ───────────────────────── */

function renderApiCall(call: ApiCallEvent): string {
  let body: unknown;
  let ok = call.status < 400;
  try {
    body = JSON.parse(call.response);
    const code = (body as { responseCode?: number }).responseCode;
    if (typeof code === "number") ok = code < 400;
  } catch {
    body = call.response;
  }
  const code = (body as { responseCode?: number })?.responseCode;
  const hasRequest = call.request && Object.keys(call.request).length > 0;

  return `<div class="api-call">
  <div class="api-head">
    <span class="kind">REQUEST</span>
    <span class="method ${call.method}">${call.method}</span>
    <span class="url">${esc(call.url)}</span>
  </div>
  <div class="api-meta">
    <span class="pill ${call.status < 400 ? "pass" : "fail"}">HTTP ${call.status}</span>
    ${typeof code === "number" ? `<span class="pill ${ok ? "pass" : "warn"}">responseCode ${code}</span>` : ""}
    <span class="muted">⏱ ${call.durationMs} ms</span>
  </div>
  ${hasRequest ? `<details><summary>📤 Request</summary><pre class="json">${esc(JSON.stringify(call.request, null, 2))}</pre></details>` : ""}
  <details><summary>📄 Response</summary><pre class="json">${highlight(typeof body === "string" ? body : JSON.stringify(body, null, 2))}</pre></details>
  <details><summary>📋 cURL</summary><pre class="curl">${esc(call.curl)}</pre></details>
</div>`;
}

/* ───────────────────────── Insights ───────────────────────── */

function groupBy(tests: TestEntry[], keys: (t: TestEntry) => string[]): Map<string, TestEntry[]> {
  const map = new Map<string, TestEntry[]>();
  for (const t of tests) for (const k of keys(t)) map.set(k, [...(map.get(k) ?? []), t]);
  return new Map([...map.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

function breakdownTable(title: string, groups: Map<string, TestEntry[]>): string {
  if (!groups.size) return "";
  return `<div class="card"><div class="card-title">${title}</div><table class="mini-table">
    <thead><tr><th></th><th>Total</th><th>✓</th><th>✗</th><th>Rate</th></tr></thead>
    <tbody>${[...groups.entries()]
      .map(([name, list]) => {
        const passed = list.filter((t) => t.status === "passed" || t.status === "flaky").length;
        const failed = list.filter((t) => t.status === "failed").length;
        const run = list.length - list.filter((t) => t.status === "skipped").length;
        return `<tr><td>${esc(name)}</td><td>${list.length}</td><td class="good">${passed}</td><td class="${failed ? "bad" : "muted"}">${failed}</td><td>${run ? Math.round((passed / run) * 100) : 0}%</td></tr>`;
      })
      .join("")}</tbody></table></div>`;
}

function slowestTable(tests: TestEntry[]): string {
  const slowest = [...tests].filter((t) => t.status !== "skipped").sort((a, b) => b.durationMs - a.durationMs).slice(0, 5);
  if (!slowest.length) return "";
  return `<div class="card"><div class="card-title">🐢 Slowest Tests</div><table class="mini-table"><tbody>${slowest
    .map((t) => `<tr><td>${esc(t.title)}</td><td class="duration">${duration(t.durationMs)}</td></tr>`)
    .join("")}</tbody></table></div>`;
}

/* ───────────────────────── Stats ───────────────────────── */

interface Stats {
  steps: number;
  actions: number;
  apiCalls: number;
  assertPassed: number;
  assertFailed: number;
  pathsTotal: number;
  pathsMissing: number;
  valuesTotal: number;
  valuesFailed: number;
  urls: string[];
}

function collectStats(node: StepNode): Stats {
  const stats: Stats = { steps: 0, actions: 0, apiCalls: 0, assertPassed: 0, assertFailed: 0, pathsTotal: 0, pathsMissing: 0, valuesTotal: 0, valuesFailed: 0, urls: [] };
  const walk = (n: StepNode) => {
    for (const e of n.events) {
      if (e.kind === "api") {
        stats.apiCalls++;
        stats.urls.push(e.url);
      } else if (e.kind === "assertion") {
        for (const r of e.rows) r.pass ? stats.assertPassed++ : stats.assertFailed++;
      } else if (e.kind === "paths") {
        stats.pathsTotal += e.rows.length;
        stats.pathsMissing += e.rows.filter((r) => !r.pass).length;
      } else if (e.kind === "values") {
        stats.valuesTotal += e.rows.length;
        stats.valuesFailed += e.rows.filter((r) => !r.pass).length;
      }
    }
    for (const c of n.children) {
      if (c.kind === "step") stats.steps++;
      if (c.kind === "action") stats.actions++;
      if (c.kind === "expect") c.error ? stats.assertFailed++ : stats.assertPassed++;
      walk(c);
    }
  };
  walk(node);
  return stats;
}

/* ───────────────────────── Small helpers ───────────────────────── */

const STATUS_ICON: Record<TestStatus, string> = { passed: "✓", failed: "✗", flaky: "⚠", skipped: "⏭" };

function statCard(label: string, value: number, cls: string): string {
  return `<div class="stat ${cls}"><div class="stat-value">${value}</div><div class="stat-label">${label}</div></div>`;
}

function filterButton(group: string, value: string, label: string, active = false): string {
  return `<button class="filter-btn${active ? " active" : ""}" data-group="${group}" data-value="${value}">${esc(label)}</button>`;
}

function pathStatus(row: AssertionRow): string {
  if (row.pass) return `<span class="pill pass">VALID</span>`;
  return row.actual === "missing" ? `<span class="pill fail">MISSING</span>` : `<span class="pill fail">TYPE</span>`;
}

function passFail(pass: boolean): string {
  return pass ? `<span class="pill pass">PASS</span>` : `<span class="pill fail">FAIL</span>`;
}

function show(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value) ?? "undefined";
}

function duration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`;
}

function esc(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * Light JSON syntax highlighting (keys, strings, numbers, booleans).
 */
function highlight(json: string): string {
  return esc(json).replace(
    /(&quot;(?:[^&]|&(?!quot;))*?&quot;)(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?)/g,
    (match, str, colon, bool, num) => {
      if (str) return colon ? `<span class="j-key">${str}</span>${colon}` : `<span class="j-str">${str}</span>`;
      if (bool) return `<span class="j-bool">${bool}</span>`;
      if (num) return `<span class="j-num">${num}</span>`;
      return match;
    },
  );
}

/* ───────────────────────── CSS & JS ───────────────────────── */

const CSS = `
:root{--bg:#f4f6fa;--card:#fff;--text:#1f2937;--muted:#6b7280;--border:#e5e7eb;--pass:#16a34a;--fail:#dc2626;--flaky:#d97706;--skip:#9ca3af;--accent:#2563eb;--code:#f8fafc}
body.dark{--bg:#0f172a;--card:#1e293b;--text:#e2e8f0;--muted:#94a3b8;--border:#334155;--code:#0b1220}
*{box-sizing:border-box}
body{margin:0;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--text)}
.container{max-width:1280px;margin:0 auto;padding:24px}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
h1{margin:0 0 6px;font-size:26px}
.meta{color:var(--muted);font-size:13px}
.theme-toggle{border:1px solid var(--border);background:var(--card);color:var(--text);border-radius:8px;padding:6px 10px;cursor:pointer;font-size:16px}
.summary{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin:20px 0 12px}
.stat{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:16px;text-align:center;border-top:4px solid var(--accent)}
.stat.passed{border-top-color:var(--pass)}.stat.failed{border-top-color:var(--fail)}.stat.flaky{border-top-color:var(--flaky)}.stat.skipped{border-top-color:var(--skip)}
.stat-value{font-size:30px;font-weight:700}.stat-label{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.05em}
.progress{display:flex;height:10px;border-radius:6px;overflow:hidden;background:var(--border)}
.seg.passed{background:var(--pass)}.seg.failed{background:var(--fail)}.seg.flaky{background:var(--flaky)}.seg.skipped{background:var(--skip)}
.rate{text-align:center;color:var(--muted)}
.insights{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin:16px 0}
.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:12px 14px}
.card-title{font-weight:600;margin-bottom:6px}
.mini-table{width:100%;border-collapse:collapse;font-size:13px}.mini-table td,.mini-table th{padding:3px 6px;text-align:left;border-bottom:1px solid var(--border)}
.toolbar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--bg);padding:10px 0;border-bottom:1px solid var(--border);margin-bottom:12px}
.filters{display:flex;gap:4px}
.filter-btn,.link-btn{border:1px solid var(--border);background:var(--card);color:var(--text);border-radius:999px;padding:5px 12px;cursor:pointer;font-size:13px}
.filter-btn.active{background:var(--accent);border-color:var(--accent);color:#fff}
#search{flex:1;min-width:200px;padding:6px 12px;border-radius:999px;border:1px solid var(--border);background:var(--card);color:var(--text)}
.scenario{background:var(--card);border:1px solid var(--border);border-left:5px solid var(--pass);border-radius:10px;margin-bottom:10px}
.scenario.failed{border-left-color:var(--fail)}.scenario.flaky{border-left-color:var(--flaky)}.scenario.skipped{border-left-color:var(--skip)}
summary{cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}
.scenario-header{display:flex;align-items:center;gap:8px;padding:12px 14px;flex-wrap:wrap}
.scenario-name{font-weight:600;flex:1}
.badge{font-size:11px;font-weight:700;text-transform:uppercase;padding:2px 8px;border-radius:999px;color:#fff}
.badge.passed{background:var(--pass)}.badge.failed{background:var(--fail)}.badge.flaky{background:var(--flaky)}.badge.skipped{background:var(--skip)}
.type-badge{font-size:11px;font-weight:700;padding:2px 8px;border-radius:6px;background:#e0e7ff;color:#3730a3}
.type-badge.api{background:#dcfce7;color:#166534}
.tag{font-size:11px;padding:1px 7px;border-radius:6px;background:var(--bg);color:var(--muted);border:1px solid var(--border)}
.retry{font-size:12px;color:var(--flaky);font-weight:600}
.duration{color:var(--muted);font-size:12px;white-space:nowrap}
.scenario-body{padding:0 14px 14px}
.exec-summary{display:flex;flex-wrap:wrap;gap:14px;padding:10px 12px;background:var(--bg);border-radius:8px;font-size:13px}
.section{margin-top:14px}.section-title{font-weight:600;margin-bottom:8px}
.test-data{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:6px 16px;background:var(--bg);padding:10px 12px;border-radius:8px;font-size:13px}
.label{color:var(--muted)}.value{font-family:ui-monospace,Menlo,monospace}
.evidence{display:flex;gap:10px;flex-wrap:wrap}.evidence img{max-width:360px;border:1px solid var(--border);border-radius:6px}.evidence video{max-width:420px;border-radius:6px}
.step{border:1px solid var(--border);border-left:3px solid var(--pass);border-radius:8px;margin:6px 0;background:var(--card)}
.step.failed{border-left-color:var(--fail)}
.step-header{display:flex;align-items:center;gap:8px;padding:7px 10px}
.step-number{min-width:26px;height:22px;padding:0 6px;border-radius:11px;background:var(--bg);display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700}
.step-icon{color:var(--pass);font-weight:700}.step.failed>.step-header .step-icon{color:var(--fail)}
.step-text{flex:1}.keyword{color:var(--accent);font-weight:600}
.step-badges{display:flex;gap:4px}
.mini{font-size:11px;padding:1px 6px;border-radius:6px;background:var(--bg)}
.step-details{padding:4px 10px 10px 36px}
.actions{margin:6px 0;font-size:13px}.actions>summary{color:var(--muted)}
.actions ul{margin:4px 0;padding-left:18px}.actions li{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-family:ui-monospace,Menlo,monospace;font-size:12px}
.table-box{border:1px solid var(--border);border-radius:8px;margin:8px 0;overflow:hidden}
.table-box>summary{display:flex;justify-content:space-between;gap:12px;padding:7px 10px;background:var(--bg)}
.table-box.paths>summary{background:rgba(37,99,235,.08)}.table-box.values>summary{background:rgba(217,119,6,.08)}
.box-title{font-weight:600}.box-summary{font-size:12px}
.hint{font-size:12px;color:var(--muted);padding:6px 10px}
table{width:100%;border-collapse:collapse;font-size:12.5px}
th{background:var(--bg);text-align:left;font-weight:600;padding:6px 8px;border-bottom:1px solid var(--border)}
td{padding:5px 8px;border-bottom:1px solid var(--border);vertical-align:top;word-break:break-word}
td.num,th.num{width:36px;color:var(--muted)}td.status,th.status{width:80px}
td.path{font-family:ui-monospace,Menlo,monospace;color:var(--accent)}td.check{color:var(--muted);font-size:12px}
tr.row-fail td{background:rgba(220,38,38,.07)}
.pill{display:inline-block;font-size:11px;font-weight:700;padding:1px 8px;border-radius:999px}
.pill.pass{background:#dcfce7;color:#166534}.pill.fail{background:#fee2e2;color:#991b1b}.pill.warn{background:#fef3c7;color:#92400e}
.api-call{border:1px solid var(--border);border-radius:8px;padding:8px 10px;margin:8px 0;background:var(--code)}
.api-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.kind{font-size:10px;font-weight:700;color:var(--muted);letter-spacing:.06em}
.method{font-size:11px;font-weight:700;padding:1px 8px;border-radius:5px;color:#fff;background:#6b7280}
.method.GET{background:#2563eb}.method.POST{background:#16a34a}.method.PUT{background:#d97706}.method.DELETE{background:#dc2626}
.url{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;word-break:break-all}
.api-meta{display:flex;gap:8px;align-items:center;margin:6px 0;font-size:12px}
.api-call details{margin-top:4px}.api-call details>summary{font-size:12.5px;color:var(--muted)}
pre{margin:6px 0;padding:10px;border-radius:6px;background:var(--card);border:1px solid var(--border);overflow:auto;max-height:420px;font:12px/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-word}
pre.error{background:rgba(220,38,38,.06);border-color:rgba(220,38,38,.35);color:var(--fail)}
.j-key{color:#7c3aed}.j-str{color:#059669}.j-num{color:#d97706}.j-bool{color:#2563eb}
.note{margin-top:10px;padding:8px 12px;border-radius:8px;background:rgba(156,163,175,.15)}
.good{color:var(--pass)}.bad{color:var(--fail)}.muted{color:var(--muted)}.small{font-size:12px}
.empty{text-align:center;color:var(--muted);padding:30px}
code{font-family:ui-monospace,Menlo,monospace}
@media(max-width:800px){.summary{grid-template-columns:repeat(2,1fr)}}
`;

const JS = `
const state = { status: "all", type: "all", q: "" };
function apply() {
  let shown = 0;
  document.querySelectorAll(".scenario").forEach((el) => {
    const ok = (state.status === "all" || el.dataset.status === state.status)
      && (state.type === "all" || el.dataset.type === state.type)
      && (!state.q || el.dataset.search.includes(state.q));
    el.hidden = !ok;
    if (ok) shown++;
  });
  document.getElementById("empty").hidden = shown > 0;
}
document.querySelectorAll(".filter-btn").forEach((btn) => btn.addEventListener("click", () => {
  document.querySelectorAll('.filter-btn[data-group="' + btn.dataset.group + '"]').forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  state[btn.dataset.group] = btn.dataset.value;
  apply();
}));
document.getElementById("search").addEventListener("input", (e) => { state.q = e.target.value.toLowerCase().trim(); apply(); });
function setAll(open) {
  document.querySelectorAll(".scenario:not([hidden]) details, .scenario:not([hidden])").forEach((d) => { d.open = open; });
}
if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) document.body.classList.add("dark");
`;
