import type { ReportData, ReportEvent } from "./recorder";

/**
 * Data model shared by RichReporter (builds it) and template (renders it).
 */

export type TestStatus = "passed" | "failed" | "flaky" | "skipped";

export interface StepNode {
  title: string;
  kind: "step" | "hook" | "action" | "expect";
  startTime: number;
  durationMs: number;
  error?: string;
  children: StepNode[];
  events: ReportEvent[];
}

export interface TestEntry {
  id: string;
  title: string;
  project: string;
  type: "web" | "api";
  location: string;
  tags: string[];
  status: TestStatus;
  durationMs: number;
  retries: number;
  errors: string[];
  root: StepNode;
  data: ReportData;
  screenshots: string[];
  video?: string;
  skipReason?: string;
}

export interface ReportModel {
  title: string;
  startedAt: Date;
  finishedAt: Date;
  platforms: string[];
  environment: string;
  workers: number;
  tests: TestEntry[];
}
