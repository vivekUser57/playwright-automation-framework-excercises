import fs from "node:fs";
import path from "node:path";
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
  TestStep,
} from "@playwright/test/reporter";
import { REPORT_ATTACHMENT, ReportData, ReportEvent } from "./recorder";
import type { ReportModel, StepNode, TestEntry, TestStatus } from "./model";
import { renderReport } from "./template";

/**
 * Custom matchers already record detailed rows, so their plain
 * "expect" steps are hidden to avoid showing every check twice.
 */
const CUSTOM_MATCHER = /toHave(CartProduct|ResponseCode|ApiMessage|Values|Styles)|toShow\w+|toAllMatchSearchTerm|toMatchBaseline/;

/**
 * BaseApi's built-in checks — already recorded as rows with values.
 */
const BASE_API_EXPECT = /^HTTP status of |should respond within \d+ ms$/;

/**
 * Playwright housekeeping actions, and API requests (shown as request cards instead).
 */
const HIDDEN_ACTION = /^(Launch browser|Create (page|context|request context)|Close (page|context|request context|browser))$|^(GET|POST|PUT|DELETE|PATCH|HEAD) "/;

/**
 * Fill actions into these fields have their typed value masked in the report.
 */
const SENSITIVE_FIELD = /pass(word)?|card[_-]?number|cvc|cvv|secret|token/i;

interface Options {
  outputFolder?: string;
  title?: string;
}

/**
 * Builds a single-page HTML report (rich-report/index.html) with:
 *   - run summary, pass rate, breakdown by area and type, slowest tests
 *   - per test: steps, Playwright actions, API calls (response + cURL),
 *     script assertion tables, baseline path validation and value assertion,
 *     test data, errors, screenshots and video
 *   - filters, search, expand/collapse and dark mode
 */
export default class RichReporter implements Reporter {
  private readonly outputFolder: string;
  private readonly title: string;
  private config!: FullConfig;
  private startedAt = new Date();
  private readonly results = new Map<string, { test: TestCase; result: TestResult; attempts: number }>();

  constructor(options: Options = {}) {
    this.outputFolder = path.resolve(options.outputFolder ?? "rich-report");
    this.title = options.title ?? "Test Report";
  }

  onBegin(config: FullConfig, _suite: Suite): void {
    this.config = config;
    this.startedAt = new Date();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const previous = this.results.get(test.id);
    this.results.set(test.id, { test, result, attempts: (previous?.attempts ?? 0) + 1 });
  }

  async onEnd(_result: FullResult): Promise<void> {
    fs.rmSync(this.outputFolder, { recursive: true, force: true });
    fs.mkdirSync(path.join(this.outputFolder, "data"), { recursive: true });

    const tests = [...this.results.values()].map(({ test, result, attempts }) => this.toEntry(test, result, attempts));
    const model: ReportModel = {
      title: this.title,
      startedAt: this.startedAt,
      finishedAt: new Date(),
      platforms: [...new Set(tests.map((t) => t.project))],
      environment: String(this.config.projects[0]?.use?.baseURL ?? ""),
      workers: this.config.workers,
      tests,
    };

    const file = path.join(this.outputFolder, "index.html");
    fs.writeFileSync(file, renderReport(model));
    console.log(`\n  Rich report: ${path.relative(process.cwd(), file)}  (npm run report:rich)\n`);
  }

  private toEntry(test: TestCase, result: TestResult, attempts: number): TestEntry {
    const project = test.parent.project()?.name ?? "default";
    const data = this.readData(result);
    const root: StepNode = {
      title: "Test",
      kind: "step",
      startTime: result.startTime.getTime(),
      durationMs: result.duration,
      children: result.steps.flatMap((s) => convertStep(s)),
      events: [],
    };
    for (const event of data.events) placeEvent(root, event);
    pruneEmptyHooks(root);

    return {
      id: test.id,
      title: test.title.replace(/@\w+\s*/g, "").trim(),
      project,
      type: project === "api" ? "api" : "web",
      location: `${path.relative(process.cwd(), test.location.file)}:${test.location.line}`,
      tags: test.tags,
      status: toStatus(test, result),
      durationMs: result.duration,
      retries: attempts - 1,
      errors: result.errors.map((e) => stripAnsi(e.message ?? e.value ?? String(e))),
      root,
      data,
      screenshots: this.copyAttachments(result, "image/png"),
      video: this.copyAttachments(result, "video/webm")[0],
      skipReason: test.annotations.find((a) => a.type === "skip")?.description,
    };
  }

  private readData(result: TestResult): ReportData {
    const attachment = result.attachments.find((a) => a.name === REPORT_ATTACHMENT);
    if (!attachment?.body) return { events: [], testData: {} };
    return JSON.parse(attachment.body.toString("utf8"));
  }

  private copyAttachments(result: TestResult, contentType: string): string[] {
    return result.attachments
      .filter((a) => a.contentType === contentType && a.path && fs.existsSync(a.path))
      .map((a) => {
        const name = `${Math.random().toString(36).slice(2, 10)}-${path.basename(a.path!)}`;
        fs.copyFileSync(a.path!, path.join(this.outputFolder, "data", name));
        return `data/${name}`;
      });
  }
}

function toStatus(test: TestCase, result: TestResult): TestStatus {
  const outcome = test.outcome();
  if (outcome === "skipped" || result.status === "skipped") return "skipped";
  if (outcome === "flaky") return "flaky";
  return outcome === "expected" ? "passed" : "failed";
}

/**
 * Keeps test.step / hooks / Playwright actions / plain expects,
 * flattening internal fixture and attachment steps.
 */
function convertStep(step: TestStep): StepNode[] {
  const base = {
    title: step.title,
    startTime: step.startTime.getTime(),
    durationMs: step.duration,
    error: step.error ? stripAnsi(step.error.message ?? "") : undefined,
    events: [] as ReportEvent[],
  };
  const children = () => step.steps.flatMap(convertStep);

  switch (step.category) {
    case "test.step":
      return [{ ...base, kind: "step", children: children() }];
    case "hook":
      return [{ ...base, kind: "hook", children: children() }];
    case "pw:api":
      return HIDDEN_ACTION.test(step.title) ? [] : [{ ...base, title: maskAction(step.title), kind: "action", children: [] }];
    case "expect":
      return CUSTOM_MATCHER.test(step.title) || BASE_API_EXPECT.test(step.title)
        ? []
        : [{ ...base, kind: "expect", children: [] }];
    default:
      return children();
  }
}

/**
 * Puts a recorded event into the deepest step/hook that was running at that time.
 * Hooks use a slightly narrower window: the test body starts within a few ms
 * of "Before Hooks" ending, and the event must not be pulled into the hook.
 */
function placeEvent(node: StepNode, event: ReportEvent): void {
  for (const child of node.children) {
    if (child.kind !== "step" && child.kind !== "hook") continue;
    const end = child.startTime + child.durationMs + (child.kind === "hook" ? -3 : 5);
    if (event.at >= child.startTime - (child.kind === "hook" ? 0 : 2) && event.at <= end) {
      placeEvent(child, event);
      return;
    }
  }
  node.events.push(event);
}

function pruneEmptyHooks(node: StepNode): boolean {
  node.children = node.children.filter(pruneEmptyHooks);
  if (node.kind !== "hook") return true;
  return node.children.length > 0 || node.events.length > 0 || !!node.error;
}

/**
 * Fill "Test@123" locator('#password')  →  Fill "***" locator('#password')
 */
function maskAction(title: string): string {
  const fill = title.match(/^(Fill|Type|Press sequentially) "(.*)" (.+)$/s);
  if (!fill || !SENSITIVE_FIELD.test(fill[3])) return title;
  return `${fill[1]} "***" ${fill[3]}`;
}

function stripAnsi(text: string): string {
  return text.replace(/\u001b\[[0-9;]*m/g, "");
}
