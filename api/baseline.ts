import fs from "node:fs";
import path from "node:path";
import { collectPathTypes, readPath } from "./jsonPath";
import type { AssertionRow } from "../reporting/recorder";

/**
 * Baselines are the source of truth for API responses.
 * One file per response shape in api/baselines/<name>.json:
 *
 *   {
 *     "paths":  { "$.responseCode": "number", "$.user.email": "string", ... },
 *     "values": { "$.responseCode": 200, "$.user.email": "{{email}}" }
 *   }
 *
 * - Path validation: every baseline path must exist in the response
 *   with the recorded type (e.g. "number", "string|null").
 * - Value assertion: every baseline value must match. "{{name}}" is replaced
 *   with the field `name` of the object passed by the test.
 *
 * Baselines are never created or changed silently: a missing file or an
 * empty "paths" list fails the test. Paths are (re)generated only with
 *   npm run baseline:update      (UPDATE_BASELINE=true; "values" are kept)
 * — review the git diff before committing.
 */

const BASELINE_DIR = path.join(__dirname, "baselines");

export interface Baseline {
  description?: string;
  paths: Record<string, string>;
  values: Record<string, unknown>;
}

export interface BaselineResult {
  pathRows: AssertionRow[];
  valueRows: AssertionRow[];
  pass: boolean;
}

/**
 * Validates a response body against its baseline.
 *
 * @param name - Baseline file name without ".json".
 * @param body - Parsed response body.
 * @param vars - Object whose fields fill "{{field}}" placeholders.
 * @throws When the baseline file is missing or has no paths.
 */
export function validateBaseline(name: string, body: unknown, vars: object = {}): BaselineResult {
  const file = path.join(BASELINE_DIR, `${name}.json`);
  const actualTypes = collectPathTypes(body);

  if (process.env.UPDATE_BASELINE === "true") {
    const existing: Partial<Baseline> = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
    const updated: Baseline = { ...existing, paths: actualTypes, values: existing.values ?? {} };
    fs.writeFileSync(file, JSON.stringify(updated, null, 2) + "\n");
  }

  if (!fs.existsSync(file)) {
    throw new Error(
      `Baseline api/baselines/${name}.json not found.\n` +
        `Create it with the "values" to check, then run: npm run baseline:update`,
    );
  }
  const baseline: Baseline = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!baseline.paths || Object.keys(baseline.paths).length === 0) {
    throw new Error(`Baseline api/baselines/${name}.json has no "paths". Run: npm run baseline:update`);
  }

  const pathRows = Object.entries(baseline.paths).map(([p, expectedType]) => {
    const actualType = actualTypes[p];
    return {
      path: p,
      expected: expectedType,
      actual: actualType ?? "missing",
      pass: actualType !== undefined && isTypeAllowed(actualType, expectedType),
    };
  });

  const valueRows = Object.entries(baseline.values).map(([p, raw]) => {
    const expected = resolvePlaceholder(raw, vars as Record<string, unknown>);
    const { found, value } = readPath(body, p);
    return { path: p, expected, actual: found ? value : "(missing)", pass: found && value === expected };
  });

  const pass = pathRows.every((r) => r.pass) && valueRows.every((r) => r.pass);
  return { pathRows, valueRows, pass };
}

/**
 * Every type seen in the response must be one of the baseline's types,
 * e.g. actual "string" is allowed by expected "string|null".
 */
function isTypeAllowed(actual: string, expected: string): boolean {
  const allowed = new Set(expected.split("|"));
  return actual.split("|").every((t) => allowed.has(t));
}

function resolvePlaceholder(raw: unknown, vars: Record<string, unknown>): unknown {
  if (typeof raw !== "string") return raw;
  const match = raw.match(/^\{\{(\w+)\}\}$/);
  if (!match) return raw;
  if (!(match[1] in vars)) throw new Error(`Baseline placeholder {{${match[1]}}} has no value`);
  return vars[match[1]];
}
