/**
 * Minimal JSONPath helpers used by baselines and value assertions.
 *
 * Supported syntax:
 *   $.user.email         object keys
 *   $.products[0].name   array index
 *   $.products[*].name   any array item (used in baseline path lists)
 */

/**
 * JSON type name of a value: "string" | "number" | "boolean" | "null" | "array" | "object".
 */
export function typeOf(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

/**
 * Lists every leaf path in a JSON value with its type, with array indexes
 * normalised to [*], e.g. { "$.products[*].id": "number" }.
 * When items of an array have different types, they are joined: "string|null".
 * An empty array is recorded as its own path with type "array".
 *
 * @param json - Parsed JSON value.
 */
export function collectPathTypes(json: unknown): Record<string, string> {
  const types = new Map<string, Set<string>>();
  const add = (path: string, type: string) => types.set(path, (types.get(path) ?? new Set()).add(type));
  const walk = (value: unknown, path: string) => {
    if (Array.isArray(value)) {
      if (value.length === 0) add(path, "array");
      value.forEach((item) => walk(item, `${path}[*]`));
    } else if (value !== null && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) walk(child, `${path}.${key}`);
    } else {
      add(path, typeOf(value));
    }
  };
  walk(json, "$");
  return Object.fromEntries(
    [...types.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([path, set]) => [path, [...set].sort().join("|")]),
  );
}

/**
 * Reads the value at a concrete path ($.a.b[0].c).
 *
 * @returns `found: false` when any segment is missing.
 */
export function readPath(json: unknown, path: string): { found: boolean; value: unknown } {
  const segments = path.replace(/^\$\.?/, "").match(/[^.[\]]+|\[\d+\]/g) ?? [];
  let current: unknown = json;
  for (const segment of segments) {
    if (current === null || typeof current !== "object") return { found: false, value: undefined };
    const key = segment.startsWith("[") ? Number(segment.slice(1, -1)) : segment;
    if (!(key in (current as Record<string | number, unknown>))) return { found: false, value: undefined };
    current = (current as Record<string | number, unknown>)[key];
  }
  return { found: true, value: current };
}
