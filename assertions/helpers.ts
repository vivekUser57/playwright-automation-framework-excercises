import { AssertionRow, record } from "../reporting/recorder";

/**
 * Shared building blocks for the custom matchers in this folder.
 */

/**
 * Compares expected vs actual values key by key (strict equality).
 *
 * @param expected - Values to check, keyed by field/path name.
 * @param actual - Values read from the page or the API.
 */
export function compareFields(
  expected: Record<string, unknown>,
  actual: Record<string, unknown>,
): AssertionRow[] {
  return Object.entries(expected).map(([path, value]) => ({
    path,
    expected: value,
    actual: actual[path],
    pass: actual[path] === value,
  }));
}

/**
 * Renders rows as an aligned ✓/✗ table for failure messages, e.g.
 *
 *   ✓ name      "Blue Top"   "Blue Top"
 *   ✗ price     "Rs. 500"    "Rs. 400"
 */
export function formatTable(rows: AssertionRow[]): string {
  const show = (value: unknown) => JSON.stringify(value) ?? "undefined";
  const pathWidth = Math.max(4, ...rows.map((r) => r.path.length));
  const expectedWidth = Math.max(8, ...rows.map((r) => show(r.expected).length));

  const header = `    ${"path".padEnd(pathWidth)}  ${"expected".padEnd(expectedWidth)}  actual`;
  const lines = rows.map(
    (r) =>
      `  ${r.pass ? "✓" : "✗"} ${r.path.padEnd(pathWidth)}  ${show(r.expected).padEnd(expectedWidth)}  ${show(r.actual)}`,
  );
  return [header, ...lines].join("\n");
}

/**
 * Records a matcher's rows as an "Assertions" table in the rich report.
 *
 * @param title - Matcher name shown above the table.
 * @param rows - The checked rows.
 */
export function recordAssertions(title: string, rows: AssertionRow[]): void {
  record({ kind: "assertion", title, rows });
}

/**
 * Re-runs `read` until `isPass` is true or the timeout expires,
 * so matchers on live pages tolerate small rendering delays.
 *
 * @returns The last value read.
 */
export async function pollUntil<T>(
  read: () => Promise<T>,
  isPass: (value: T) => boolean,
  timeoutMs: number,
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  let value = await read();
  while (!isPass(value) && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    value = await read();
  }
  return value;
}
