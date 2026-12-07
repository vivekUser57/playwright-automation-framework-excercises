import { defineConfig, devices, ReporterDescription } from "@playwright/test";
import { BASE_URL } from "./config/urls";

/**
 * Parameterized reporting — pick a reporter without touching this file:
 *
 *   REPORT_TYPE=html    npx playwright test   -> Playwright HTML report (default)
 *   REPORT_TYPE=allure  npx playwright test   -> Allure results (allure-results/)
 *   REPORT_TYPE=json    npx playwright test   -> test-results/results.json
 *   REPORT_TYPE=all     npx playwright test   -> html + allure + json together
 *
 * See the npm scripts in package.json for shortcuts (npm run test:allure, ...).
 */
/**
 * Run settings — every value can be changed from the command line:
 *
 *   PARALLEL=true   run tests inside a file in parallel   (default: true)
 *   WORKERS=6       number of parallel browsers           (default: 1 on CI, auto locally)
 *   RETRIES=1       re-run only FAILED tests N times       (default: 2 on CI, 0 locally)
 *   PLATFORM=web    web | mobile | all                     (default: web)
 *   BROWSER=chrome  chrome (installed Google Chrome) | chromium (bundled)
 *                                                          (default: chrome locally, chromium on CI)
 *   HEADLESS=true   hide the browser                       (default: true on CI, false locally)
 *
 * Example:
 *   PARALLEL=true WORKERS=6 RETRIES=1 PLATFORM=web npx playwright test --grep @home
 */
const isCI = !!process.env.CI;

const envBool = (name: string, fallback: boolean): boolean =>
  process.env[name] === undefined ? fallback : process.env[name] === "true";

const envNumber = (name: string, fallback?: number): number | undefined =>
  process.env[name] === undefined ? fallback : Number(process.env[name]);

const PARALLEL = envBool("PARALLEL", true);
const WORKERS = envNumber("WORKERS", isCI ? 1 : undefined);
const RETRIES = envNumber("RETRIES", isCI ? 2 : 0);
const HEADLESS = envBool("HEADLESS", isCI);
const PLATFORM = (process.env.PLATFORM || "web") as "web" | "mobile" | "all";
const BROWSER = (process.env.BROWSER || (isCI ? "chromium" : "chrome")) as "chrome" | "chromium";

/**
 * Browser setups for each PLATFORM.
 */
const webProjects = [
  {
    name: BROWSER,
    use: {
      ...devices["Desktop Chrome"],
      /* "chrome" = your installed Google Chrome; "chromium" = Playwright's bundled browser. */
      channel: BROWSER === "chrome" ? "chrome" : undefined,
    },
  },
];
const mobileProjects = [
  { name: "mobile-chrome", use: { ...devices["Pixel 7"] } },
];
const projects = {
  web: webProjects,
  mobile: mobileProjects,
  all: [...webProjects, ...mobileProjects],
}[PLATFORM];

if (!projects) {
  throw new Error(`Unknown PLATFORM "${PLATFORM}". Use: web | mobile | all`);
}

type ReportType = "html" | "allure" | "json" | "all";

const REPORT_TYPE = (process.env.REPORT_TYPE as ReportType) || "html";
const wants = (type: ReportType) => REPORT_TYPE === type || REPORT_TYPE === "all";

const reporters: ReporterDescription[] = [["list"]];

if (wants("html")) {
  /*
   * `report/` is wiped by `pretest`, so each run overwrites the previous report.
   * open: "on-failure" auto-opens the report only when tests fail.
   */
  reporters.push(["html", { open: "on-failure", outputFolder: "report" }]);
}
if (wants("allure")) {
  reporters.push(["allure-playwright", { resultsDir: "allure-results" }]);
}
if (wants("json")) {
  reporters.push(["json", { outputFile: "test-results/results.json" }]);
}

/*
 * Always emit JUnit too — Jenkins reads it natively for pass/fail trend
 * graphs, regardless of which "human" report was requested.
 */
reporters.push(["junit", { outputFile: "test-results/junit.xml" }]);

/*
 * Rich HTML report (always on): steps, API calls with cURL, assertion tables,
 * baseline path validation + value assertion, screenshots. Open: npm run report:rich
 */
reporters.push([
  "./reporting/RichReporter.ts",
  { outputFolder: "rich-report", title: process.env.REPORT_TITLE || "Automation Exercise — Test Report" },
]);

/**
 * See https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: "./tests",
  fullyParallel: PARALLEL,
  workers: WORKERS,
  retries: RETRIES,

  /* Fail the build on CI if test.only was left in the source. */
  forbidOnly: isCI,

  reporter: reporters,

  /* Maximum time one test can run for. */
  timeout: 60_000,

  use: {
    baseURL: BASE_URL,

    /* Debug artifacts: trace on first retry, screenshot/video on failure. */
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",

    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },

  projects: [
    ...projects.map((project) => ({
      ...project,
      /* Browser projects run only the web specs. */
      testMatch: "**/web/**/*.spec.ts",
      use: { ...project.use, headless: HEADLESS },
    })),
    {
      /* API tests: no browser, run once regardless of PLATFORM. */
      name: "api",
      testMatch: "**/api/**/*.spec.ts",
      timeout: 30_000,
      use: {
        extraHTTPHeaders: { Accept: "application/json" },
      },
    },
  ],
});
