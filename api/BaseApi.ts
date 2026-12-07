import { APIRequestContext, expect, test } from "@playwright/test";
import { record, redact } from "../reporting/recorder";
import { recordAssertions } from "../assertions/helpers";

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

/**
 * Maximum accepted response time per call, in ms (soft check).
 * Override with API_MAX_RESPONSE_MS=3000.
 */
const MAX_RESPONSE_MS = Number(process.env.API_MAX_RESPONSE_MS) || 5_000;

/**
 * Optional request data.
 *   form   → sent as application/x-www-form-urlencoded (what this site expects)
 *   params → sent as query string (?email=...)
 */
export interface RequestOptions {
  form?: Record<string, string>;
  params?: Record<string, string>;
}

/**
 * Base class for every API client (the API equivalent of BasePage).
 *
 * Every call goes through `send()`, which:
 *   1. sends the request
 *   2. records request + response (with cURL) for the HTML reports
 *   3. checks the HTTP status — this site always answers 200 and puts
 *      the real status in `body.responseCode`
 *   4. soft-checks the response time (reported, but doesn't stop the test)
 *   5. parses the body (sent as JSON, but labelled text/html) and returns it typed
 *
 * Structure and values are validated in the tests against baselines
 * (expect(body).toMatchBaseline(...)) — the baseline is the source of truth.
 */
export abstract class BaseApi {
  constructor(protected readonly request: APIRequestContext) {}

  /**
   * Sends a request and returns the parsed body.
   *
   * @param method - HTTP method.
   * @param path - Endpoint from `API_ENDPOINTS`.
   * @param options - Form fields and/or query parameters.
   * @throws When the body is not JSON.
   */
  protected async send<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<T> {
    const startedAt = Date.now();
    const response = await this.request.fetch(path, {
      method,
      form: options.form,
      params: options.params,
    });
    const text = await response.text();
    const durationMs = Date.now() - startedAt;

    const request = redact({ ...options.form, ...options.params });
    record({
      kind: "api",
      method,
      url: response.url(),
      status: response.status(),
      durationMs,
      request,
      response: text,
      curl: toCurl(method, response.url(), options.form ? request : undefined),
    }, startedAt);
    recordAssertions("BaseApi", [
      { path: "HTTP status", expected: 200, actual: response.status(), pass: response.status() === 200 },
      { path: "Response time (ms)", expected: `< ${MAX_RESPONSE_MS}`, actual: durationMs, pass: durationMs < MAX_RESPONSE_MS },
    ]);
    await test.info().attach(`${method} ${path}`, {
      contentType: "application/json",
      body: JSON.stringify({ request, status: response.status(), durationMs, response: text }, null, 2),
    });

    expect(response.status(), `HTTP status of ${method} ${path}`).toBe(200);
    expect
      .soft(durationMs, `${method} ${path} should respond within ${MAX_RESPONSE_MS} ms`)
      .toBeLessThan(MAX_RESPONSE_MS);

    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error(`${method} ${path} did not return JSON:\n${text.slice(0, 500)}`);
    }
  }
}

/**
 * Builds a copy-pasteable cURL command (secrets already redacted).
 */
function toCurl(method: string, url: string, form?: Record<string, unknown>): string {
  const lines = [`curl -X ${method} '${url}'`, `  -H 'Accept: application/json'`];
  for (const [key, value] of Object.entries(form ?? {})) {
    lines.push(`  --data-urlencode '${key}=${String(value)}'`);
  }
  return lines.join(" \\\n");
}
