import type { TestInfo } from "@playwright/test";

/**
 * Collects structured data during a test (API calls, assertion rows,
 * baseline validations, test data) and attaches it to the test result,
 * where the RichReporter picks it up to build the HTML report.
 *
 * Started and flushed automatically by the auto fixture in pomFixture.ts.
 */

export interface AssertionRow {
  path: string;
  expected: unknown;
  actual: unknown;
  pass: boolean;
}

export interface ApiCallEvent {
  kind: "api";
  at: number;
  method: string;
  url: string;
  status: number;
  durationMs: number;
  request?: Record<string, unknown>;
  response: string;
  curl: string;
}

export interface AssertionEvent {
  kind: "assertion";
  at: number;
  title: string;
  rows: AssertionRow[];
}

export interface ValidationEvent {
  kind: "paths" | "values";
  at: number;
  baseline: string;
  rows: AssertionRow[];
}

export type ReportEvent = ApiCallEvent | AssertionEvent | ValidationEvent;

export interface ReportData {
  events: ReportEvent[];
  testData: Record<string, string>;
}

export const REPORT_ATTACHMENT = "rich-report-data";

let current: ReportData | null = null;

/**
 * Starts a fresh recording for the current test.
 */
export function startRecording(): void {
  current = { events: [], testData: {} };
}

/**
 * Adds an event (no-op outside a test).
 *
 * @param at - When it happened; defaults to now.
 */
type WithoutTime<T> = T extends unknown ? Omit<T, "at"> : never;

export function record(event: WithoutTime<ReportEvent>, at = Date.now()): void {
  current?.events.push({ ...event, at } as ReportEvent);
}

/**
 * Shows key/value pairs in the "Test Data Used" panel of the report.
 */
export function recordTestData(data: Record<string, string>): void {
  if (current) Object.assign(current.testData, data);
}

/**
 * Attaches the recording to the test result and resets it.
 */
export async function flushRecording(testInfo: TestInfo): Promise<void> {
  if (!current) return;
  const data = current;
  current = null;
  if (data.events.length === 0 && Object.keys(data.testData).length === 0) return;
  await testInfo.attach(REPORT_ATTACHMENT, {
    contentType: "application/json",
    body: JSON.stringify(data),
  });
}

/**
 * Hides secret values (passwords, tokens) before they reach the report.
 */
export function redact<T extends Record<string, unknown> | undefined>(data: T): T {
  if (!data) return data;
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) =>
      /pass|token|secret|authorization/i.test(key) ? [key, "***REDACTED***"] : [key, value],
    ),
  ) as T;
}
