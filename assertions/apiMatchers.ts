import type { ExpectMatcherState, MatcherReturnType } from "@playwright/test";
import type { Product } from "../api/responses";
import type { AssertionRow } from "../reporting/recorder";
import { record } from "../reporting/recorder";
import { readPath } from "../api/jsonPath";
import { validateBaseline } from "../api/baseline";
import { formatTable, recordAssertions } from "./helpers";

/**
 * Custom API matchers. Each one records its rows for the rich report
 * and, on failure, prints a ✓/✗ table of what differs.
 *
 * Script assertions (written in the test):
 *   expect(body).toHaveResponseCode(200);
 *   expect(body).toHaveApiMessage(405, "This request method is not supported.");
 *   expect(body).toHaveValues({ "$.user.city": "Mumbai" });
 *   expect(body.products).toAllMatchSearchTerm("top");
 *
 * Baseline (api/baselines/<name>.json):
 *   expect(body).toMatchBaseline("userDetail", { email: user.email });
 */
export const apiMatchers = {
  /**
   * `$.responseCode` equals `expected`.
   */
  toHaveResponseCode(this: ExpectMatcherState, body: { responseCode: number }, expected: number): MatcherReturnType {
    const name = "toHaveResponseCode";
    const rows = valueRows(body, { "$.responseCode": expected });
    return result(this, name, rows, "body", "code", body);
  },

  /**
   * `$.responseCode` and `$.message` both match.
   */
  toHaveApiMessage(
    this: ExpectMatcherState,
    body: { responseCode: number; message: string },
    responseCode: number,
    message: string,
  ): MatcherReturnType {
    const name = "toHaveApiMessage";
    const rows = valueRows(body, { "$.responseCode": responseCode, "$.message": message });
    return result(this, name, rows, "body", "responseCode, message", body);
  },

  /**
   * Every JSON path in `expected` has the given value.
   */
  toHaveValues(this: ExpectMatcherState, body: unknown, expected: Record<string, unknown>): MatcherReturnType {
    const name = "toHaveValues";
    return result(this, name, valueRows(body, expected), "body", "values", body);
  },

  /**
   * The list is non-empty and every product's name or category contains
   * the search term (case-insensitive). One row per product.
   */
  toAllMatchSearchTerm(this: ExpectMatcherState, products: Product[], term: string): MatcherReturnType {
    const name = "toAllMatchSearchTerm";
    const needle = term.toLowerCase();
    const rows: AssertionRow[] =
      products.length === 0
        ? [{ path: "$.products", expected: "not empty", actual: "empty", pass: false }]
        : products.map((p, i) => ({
            path: `$.products[${i}]`,
            expected: `contains "${term}"`,
            actual: `${p.name} (${p.category.category})`,
            pass: `${p.name} ${p.category.category}`.toLowerCase().includes(needle),
          }));
    return result(this, name, rows, "products", "term", undefined);
  },

  /**
   * Path validation + value assertion against api/baselines/<baseline>.json.
   * Both appear as separate sections in the rich report.
   *
   * @param baseline - Baseline file name without ".json".
   * @param vars - Values for "{{var}}" placeholders in the baseline.
   */
  toMatchBaseline(
    this: ExpectMatcherState,
    body: unknown,
    baseline: string,
    vars: object = {},
  ): MatcherReturnType {
    const name = "toMatchBaseline";
    const { pathRows, valueRows: values, pass } = validateBaseline(baseline, body, vars);
    record({ kind: "paths", baseline, rows: pathRows });
    if (values.length > 0) record({ kind: "values", baseline, rows: values });

    const failed = [...pathRows, ...values].filter((r) => !r.pass);
    return {
      name,
      pass,
      message: () =>
        `${this.utils.matcherHint(name, "body", "baseline", { isNot: this.isNot })}\n\n` +
        `Baseline "${baseline}": ${pathRows.filter((r) => r.pass).length}/${pathRows.length} paths, ` +
        `${values.filter((r) => r.pass).length}/${values.length} values\n` +
        (failed.length ? formatTable(failed) : "all checks passed"),
    };
  },
};

/**
 * Reads each JSON path from `body` and compares it with the expected value.
 */
function valueRows(body: unknown, expected: Record<string, unknown>): AssertionRow[] {
  return Object.entries(expected).map(([path, value]) => {
    const { found, value: actual } = readPath(body, path);
    return { path, expected: value, actual: found ? actual : "(missing)", pass: found && actual === value };
  });
}

/**
 * Records the rows and builds the matcher result with a ✓/✗ failure table.
 */
function result(
  state: ExpectMatcherState,
  name: string,
  rows: AssertionRow[],
  received: string,
  expectedLabel: string,
  body: unknown,
): MatcherReturnType {
  recordAssertions(name, rows);
  const pass = rows.every((r) => r.pass);
  return {
    name,
    pass,
    message: () =>
      `${state.utils.matcherHint(name, received, expectedLabel, { isNot: state.isNot })}\n\n` +
      formatTable(rows) +
      (body === undefined ? "" : `\n\nFull response:\n${JSON.stringify(body, null, 2).slice(0, 1000)}`),
  };
}
