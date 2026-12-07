<div align="center">

# 🎭 Playwright Automation Framework

**UI + API automation suite for [automationexercise.com](https://automationexercise.com/)**
Built with Playwright + TypeScript · CI-driven with Jenkins · Reports in HTML, Allure, or JSON — your choice.

[![Playwright](https://img.shields.io/badge/Playwright-1.61-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)](https://playwright.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Jenkins](https://img.shields.io/badge/CI-Jenkins-D24939?style=for-the-badge&logo=jenkins&logoColor=white)](https://www.jenkins.io/)
[![Allure](https://img.shields.io/badge/Reports-Allure-FF6E42?style=for-the-badge)](https://allurereport.org/)
[![Node.js](https://img.shields.io/badge/Node.js-LTS-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)

</div>

---

## 📌 Overview

End-to-end tests for a live e-commerce demo site: registration, login, products, cart, checkout, contact form — plus API tests for its public REST API.

Built around the **Page Object Model (POM)**, reusable **flows**, typed test data and data factories — so specs stay short and only describe *behavior*, not implementation.

## 🗂️ Project Structure

```
playwright-automation-framework-excercises/
├── api/                           # API clients (the API equivalent of pages/)
│   ├── BaseApi.ts                 # send(): request → record for report → status/time checks → typed body
│   ├── responses.ts               # TypeScript shapes of responses (compile-time only)
│   ├── jsonPath.ts                # $.a.b[0].c reader + path collector
│   ├── baseline.ts                # Path validation + value assertion against baselines/
│   ├── baselines/                 # Expected paths + values per API (JSON)
│   ├── ProductsApi.ts             # API 1, 2, 5, 6
│   ├── BrandsApi.ts               # API 3, 4
│   └── AccountApi.ts              # API 7 – 14 (+ automatic account cleanup)
├── assertions/                    # Custom expect matchers (✓/✗ tables, recorded for the report)
│   ├── helpers.ts                 # compareFields, formatTable, recordAssertions, pollUntil
│   ├── webMatchers.ts             # toHaveCartProduct, toShowCompleteProductDetails, toShowAddressOf
│   └── apiMatchers.ts             # toHaveResponseCode, toHaveApiMessage, toHaveValues, toAllMatchSearchTerm, toMatchBaseline
├── config/
│   └── urls.ts                    # BASE_URL, page URLs and API_ENDPOINTS (single source of truth)
├── data-factory/                  # Random test data (Faker.js)
│   ├── registerUserFactory.ts     # RegisterUser with a unique email per call
│   ├── contactUsFactory.ts        # Contact Us form data
│   └── paymentFactory.ts          # Dummy card data
├── fixtures/
│   └── pomFixture.ts              # Injects pages, flows, API clients + auto account cleanup
├── flows/                         # Journeys that span several pages
│   ├── AccountFlow.ts             # register / login / delete account
│   └── OrderFlow.ts               # product → cart → checkout → payment
├── pages/                         # One Page Object per page
│   ├── BasePage.ts                # Shared by every page: footer subscription, scrolling, helpers
│   ├── HomePage.ts                # Home + top navbar + recommended items
│   ├── LoginPage.ts               # Login form + signup mini-form
│   ├── SignupPage.ts              # "Enter Account Information" form
│   ├── ConfirmationPage.ts        # "Account Created!" / "Account Deleted!"
│   ├── ProductPage.ts             # Listing, detail, search, categories, brands, reviews
│   ├── CartPage.ts                # Cart rows, remove, proceed to checkout
│   ├── CheckoutPage.ts            # Address / order review / place order
│   ├── PaymentPage.ts             # Card form, confirm, invoice download
│   └── ContactUsPage.ts           # Contact form + file upload
├── test-data/
│   ├── registerData.json          # Baseline user (email is replaced per run)
│   └── sample.pdf                 # Upload file used by TC006
├── types/                         # TypeScript interfaces (one per file)
├── tests/
│   ├── web/                       # UI tests (browser)
│   │   ├── Register.spec.ts       # @register  TC001, TC005
│   │   ├── Login.spec.ts          # @login     TC002–TC004
│   │   ├── Home.spec.ts           # @home      TC006, TC007, TC010, TC011, TC025, TC026
│   │   ├── Product.spec.ts        # @product   TC008, TC009, TC012, TC013, TC017–TC022
│   │   └── Checkout.spec.ts       # @checkout  TC014–TC016, TC023, TC024
│   └── api/                       # @api (no browser)
│       ├── Products.api.spec.ts   # API1, API2, API5, API6
│       ├── Brands.api.spec.ts     # API3, API4
│       └── Account.api.spec.ts    # API7 – API14
├── reporting/                     # Rich HTML report
│   ├── recorder.ts                # Collects API calls, assertion rows, test data during a test
│   ├── RichReporter.ts            # Playwright reporter → rich-report/index.html
│   ├── model.ts                   # Report data model
│   └── template.ts                # HTML / CSS / JS of the report
├── scripts/                       # Jenkins helpers + open-report.js
├── Jenkinsfile                    # CI pipeline (runs @regression)
├── playwright.config.ts           # Run settings, browsers, reporters
├── package.json
└── tsconfig.json
```

## ✅ Test Coverage

### UI — [automationexercise.com/test_cases](https://www.automationexercise.com/test_cases)

| # | Test Case | Status | Spec |
|---|---|---|---|
| TC001 | [Register User](https://www.automationexercise.com/test_cases#collapse1) | ✅ Automated | [Register.spec.ts](tests/web/Register.spec.ts) |
| TC002 | [Login User with correct email and password](https://www.automationexercise.com/test_cases#collapse2) | ✅ Automated | [Login.spec.ts](tests/web/Login.spec.ts) |
| TC003 | [Login User with incorrect email and password](https://www.automationexercise.com/test_cases#collapse3) | ✅ Automated | [Login.spec.ts](tests/web/Login.spec.ts) |
| TC004 | [Logout User](https://www.automationexercise.com/test_cases#collapse4) | ✅ Automated | [Login.spec.ts](tests/web/Login.spec.ts) |
| TC005 | [Register User with existing email](https://www.automationexercise.com/test_cases#collapse5) | ✅ Automated | [Register.spec.ts](tests/web/Register.spec.ts) |
| TC006 | [Contact Us Form](https://www.automationexercise.com/test_cases#collapse6) | ✅ Automated (runs on CI only — skipped locally) | [Home.spec.ts](tests/web/Home.spec.ts) |
| TC007 | [Verify Test Cases Page](https://www.automationexercise.com/test_cases#collapse7) | ✅ Automated | [Home.spec.ts](tests/web/Home.spec.ts) |
| TC008 | [Verify All Products and product detail page](https://www.automationexercise.com/test_cases#collapse8) | ✅ Automated | [Product.spec.ts](tests/web/Product.spec.ts) |
| TC009 | [Search Product](https://www.automationexercise.com/test_cases#collapse9) | ✅ Automated | [Product.spec.ts](tests/web/Product.spec.ts) |
| TC010 | [Verify Subscription in home page](https://www.automationexercise.com/test_cases#collapse10) | ✅ Automated | [Home.spec.ts](tests/web/Home.spec.ts) |
| TC011 | [Verify Subscription in Cart page](https://www.automationexercise.com/test_cases#collapse11) | ✅ Automated | [Home.spec.ts](tests/web/Home.spec.ts) |
| TC012 | [Add Products in Cart](https://www.automationexercise.com/test_cases#collapse12) | ✅ Automated | [Product.spec.ts](tests/web/Product.spec.ts) |
| TC013 | [Verify Product quantity in Cart](https://www.automationexercise.com/test_cases#collapse13) | ✅ Automated | [Product.spec.ts](tests/web/Product.spec.ts) |
| TC014 | [Place Order: Register while Checkout](https://www.automationexercise.com/test_cases#collapse14) | ✅ Automated | [Checkout.spec.ts](tests/web/Checkout.spec.ts) |
| TC015 | [Place Order: Register before Checkout](https://www.automationexercise.com/test_cases#collapse15) | ✅ Automated | [Checkout.spec.ts](tests/web/Checkout.spec.ts) |
| TC016 | [Place Order: Login before Checkout](https://www.automationexercise.com/test_cases#collapse16) | ✅ Automated | [Checkout.spec.ts](tests/web/Checkout.spec.ts) |
| TC017 | [Remove Products From Cart](https://www.automationexercise.com/test_cases#collapse17) | ✅ Automated | [Product.spec.ts](tests/web/Product.spec.ts) |
| TC018 | [View Category Products](https://www.automationexercise.com/test_cases#collapse18) | ✅ Automated | [Product.spec.ts](tests/web/Product.spec.ts) |
| TC019 | [View & Cart Brand Products](https://www.automationexercise.com/test_cases#collapse19) | ✅ Automated | [Product.spec.ts](tests/web/Product.spec.ts) |
| TC020 | [Search Products and Verify Cart After Login](https://www.automationexercise.com/test_cases#collapse20) | ✅ Automated | [Product.spec.ts](tests/web/Product.spec.ts) |
| TC021 | [Add review on product](https://www.automationexercise.com/test_cases#collapse21) | ✅ Automated | [Product.spec.ts](tests/web/Product.spec.ts) |
| TC022 | [Add to cart from Recommended items](https://www.automationexercise.com/test_cases#collapse22) | ✅ Automated | [Product.spec.ts](tests/web/Product.spec.ts) |
| TC023 | [Verify address details in checkout page](https://www.automationexercise.com/test_cases#collapse23) | ✅ Automated | [Checkout.spec.ts](tests/web/Checkout.spec.ts) |
| TC024 | [Download Invoice after purchase order](https://www.automationexercise.com/test_cases#collapse24) | ✅ Automated | [Checkout.spec.ts](tests/web/Checkout.spec.ts) |
| TC025 | [Verify Scroll Up using 'Arrow' button and Scroll Down functionality](https://www.automationexercise.com/test_cases#collapse25) | ✅ Automated | [Home.spec.ts](tests/web/Home.spec.ts) |
| TC026 | [Verify Scroll Up without 'Arrow' button and Scroll Down functionality](https://www.automationexercise.com/test_cases#collapse26) | ✅ Automated | [Home.spec.ts](tests/web/Home.spec.ts) |

> **Automated: 26 / 26**

### API — [automationexercise.com/api_list](https://automationexercise.com/api_list)

| # | API | Method | Expected `responseCode` | Spec |
|---|---|---|---|---|
| API1 | [Get All Products List](https://automationexercise.com/api_list#collapse1) | GET `/api/productsList` | 200 + products list | [Products.api.spec.ts](tests/api/Products.api.spec.ts) |
| API2 | [POST To All Products List](https://automationexercise.com/api_list#collapse2) | POST `/api/productsList` | 405 not supported | [Products.api.spec.ts](tests/api/Products.api.spec.ts) |
| API3 | [Get All Brands List](https://automationexercise.com/api_list#collapse3) | GET `/api/brandsList` | 200 + brands list | [Brands.api.spec.ts](tests/api/Brands.api.spec.ts) |
| API4 | [PUT To All Brands List](https://automationexercise.com/api_list#collapse4) | PUT `/api/brandsList` | 405 not supported | [Brands.api.spec.ts](tests/api/Brands.api.spec.ts) |
| API5 | [POST To Search Product (top, tshirt, jean)](https://automationexercise.com/api_list#collapse5) | POST `/api/searchProduct` | 200 + matching products | [Products.api.spec.ts](tests/api/Products.api.spec.ts) |
| API6 | [POST To Search Product without search_product](https://automationexercise.com/api_list#collapse6) | POST `/api/searchProduct` | 400 bad request | [Products.api.spec.ts](tests/api/Products.api.spec.ts) |
| API7 | [POST To Verify Login with valid details](https://automationexercise.com/api_list#collapse7) | POST `/api/verifyLogin` | 200 User exists! | [Account.api.spec.ts](tests/api/Account.api.spec.ts) |
| API8 | [POST To Verify Login without email](https://automationexercise.com/api_list#collapse8) | POST `/api/verifyLogin` | 400 bad request | [Account.api.spec.ts](tests/api/Account.api.spec.ts) |
| API9 | [DELETE To Verify Login](https://automationexercise.com/api_list#collapse9) | DELETE `/api/verifyLogin` | 405 not supported | [Account.api.spec.ts](tests/api/Account.api.spec.ts) |
| API10 | [POST To Verify Login with invalid details](https://automationexercise.com/api_list#collapse10) | POST `/api/verifyLogin` | 404 User not found! | [Account.api.spec.ts](tests/api/Account.api.spec.ts) |
| API11 | [POST To Create/Register User Account](https://automationexercise.com/api_list#collapse11) | POST `/api/createAccount` | 201 User created! | [Account.api.spec.ts](tests/api/Account.api.spec.ts) |
| API12 | [DELETE METHOD To Delete User Account](https://automationexercise.com/api_list#collapse12) | DELETE `/api/deleteAccount` | 200 Account deleted! | [Account.api.spec.ts](tests/api/Account.api.spec.ts) |
| API13 | [PUT METHOD To Update User Account](https://automationexercise.com/api_list#collapse13) | PUT `/api/updateAccount` | 200 User updated! | [Account.api.spec.ts](tests/api/Account.api.spec.ts) |
| API14 | [GET user account detail by email](https://automationexercise.com/api_list#collapse14) | GET `/api/getUserDetailByEmail` | 200 + user detail | [Account.api.spec.ts](tests/api/Account.api.spec.ts) |

> **Automated: 14 / 14**

> ℹ️ The site always answers **HTTP 200**; the real status is `responseCode` in the JSON body. `BaseApi` handles this once for every API client.

**How API tests work**
- Every call goes through `BaseApi.send()`, which records the request and response for the reports and checks HTTP status and response time.
- **Baselines (`api/baselines/*.json`) are the source of truth** for response structure (paths + types) and key values — see [Assertions](#-assertions).
- `api/responses.ts` only gives TypeScript types for autocomplete; it does not validate anything at runtime.
- `apiUser` is a ready-made account created through the API before the test; every account created through `accountApi` is deleted after the test.
- API5 is data-driven: one test per search term.

## 🛠️ Tech Stack

| Layer | Tool |
|---|---|
| Automation | [Playwright](https://playwright.dev/) `^1.61` (UI + API) |
| Language | TypeScript (strict mode) |
| Test data | [@faker-js/faker](https://fakerjs.dev/) |
| Design pattern | Page Object Model + Flows |
| CI | Jenkins |
| Reporting | Playwright HTML · Allure · JSON · JUnit — parameterized |

## 🚀 Getting Started

```bash
git clone https://github.com/vivekUser57/playwright-automation-framework-excercises.git
cd playwright-automation-framework-excercises
npm install
npx playwright install chromium     # only needed for BROWSER=chromium / CI
```

Locally, tests open your installed **Google Chrome** by default.

## 🧪 Running Tests

### By area (tags)

| Command | Runs |
|---|---|
| `npm run test:home` | Home / Contact Us / Subscription / Scrolling |
| `npm run test:login` | Login |
| `npm run test:register` | Registration |
| `npm run test:product` | Products & Cart |
| `npm run test:checkout` | Checkout |
| `npm run test:api` | API (no browser) |
| `npm run test:regression` | Everything (what Jenkins runs) |

Combine tags with `--grep`:

```bash
npx playwright test --grep "@home|@login"       # home OR login
npx playwright test --grep-invert "@checkout"   # everything except checkout
```

### Other useful commands

```bash
npm test                                   # full suite → HTML report
npx playwright test tests/web/Login.spec.ts   # one file
npx playwright test -g "TC002"             # one test case
npx playwright test --last-failed          # re-run only the failures of the last run
npm run test:ui                            # interactive UI mode
npm run typecheck                          # compile check, no browser
```

### Run settings

Every setting can be changed per run with an environment variable:

| Variable | Values | Default |
|---|---|---|
| `PARALLEL` | `true` / `false` | `true` |
| `WORKERS` | number | 1 on CI · auto locally |
| `RETRIES` | number — only **failed** tests are re-run | 2 on CI · 0 locally |
| `PLATFORM` | `web` / `mobile` / `all` | `web` |
| `BROWSER` | `chrome` (installed Google Chrome) / `chromium` (bundled) | `chrome` locally · `chromium` on CI |
| `HEADLESS` | `true` / `false` | `true` on CI · `false` locally |
| `API_MAX_RESPONSE_MS` | number — response-time limit per API call (soft check) | `5000` |
| `UPDATE_BASELINE` | `true` — rewrite baseline paths from actual responses | — |
| `REPORT_TITLE` | title of the rich report | `Automation Exercise — Test Report` |
| `REPORT_TYPE` | `html` / `allure` / `json` / `all` | `html` |

```bash
PARALLEL=true WORKERS=4 RETRIES=1 PLATFORM=web npx playwright test --grep @home
```

A test that fails and then passes on retry is marked **flaky** in the report.

## 🌟 Rich Report

Every run writes a single-page report to **`rich-report/index.html`**:

```bash
npm test                 # or any test command
npm run report:rich      # open it
```

| Section | Shows |
|---|---|
| Header | Platforms, environment, workers, run start / generated time |
| Summary | Total · Passed · Failed · Flaky · Skipped cards, pass-rate bar, duration |
| Insights | Pass rate **by area** (tag) and **by type** (Web / API), 🐢 slowest tests |
| Toolbar | Status filter, Web/API filter, search (title, tag, URL), expand/collapse all, 🌓 dark mode |
| Per test | Execution summary (steps, actions, API calls, assertions, paths, values), test data used, errors, screenshot + video |
| Execution flow | Numbered steps and hooks; browser actions + checks in time order; **API request cards** (method, URL, HTTP status, `responseCode`, duration, request, highlighted response, cURL) |
| Per API call | **📋 Assertions** (script assertions) → **🧭 Path Validation** → **🎯 Value Assertion** |

Passwords and tokens are shown as `***REDACTED***` in requests and cURL commands.

## 📑 Playwright HTML Report

`npm test` produces a self-contained HTML report at `report/index.html` with every test — passed, failed, skipped, flaky — plus traces, screenshots, videos and the step timeline.

- **Overwritten on every run** — `pretest` wipes `report/` and `test-results/` first.
- **Auto-opens on failure** — passing runs stay quiet.
- **Open it anytime:** `npm run report:html`

## 📊 Reporting — pick the format you need

| Command | Produces | Best for |
|---|---|---|
| `npm run test:html` | `report/` (interactive HTML) | Local debugging, trace viewer |
| `npm run test:allure` | `allure-results/` | Jenkins trend dashboards |
| `npm run test:json` | `test-results/results.json` | Feeding other tools |
| `npm run test:all-reports` | All of the above | CI runs with multiple consumers |

A `junit.xml` is always written to `test-results/`, since Jenkins reads it natively for trend graphs.

```bash
npm run report:html       # open the Playwright HTML report
npm run report:allure     # generate + open the Allure report
```

**Allure in Jenkins:**
1. Install the **Allure Jenkins Plugin** (Manage Jenkins → Plugins).
2. Register the **Allure Commandline** tool under Manage Jenkins → Tools.
3. Add a post-build action **"Allure Report"** pointing at `allure-results`.
4. A permanent **Allure Report** link with history appears in the job sidebar.

The Playwright HTML report works the same way — archive `report/**` and use the **HTML Publisher** plugin.

## 🔁 CI — Jenkins

The [`Jenkinsfile`](Jenkinsfile) installs dependencies, runs `--grep "@regression"` with `REPORT_TYPE=all`, then runs the helpers in `scripts/` (rich report, metrics, summary, Slack notification).

## ⚙️ Configuration Notes

- Base URL: `config/urls.ts → BASE_URL` (also used as `baseURL` in `playwright.config.ts`)
- UI tests run in the browser projects; API tests run once in a separate **`api`** project with no browser
- Tracing: on first retry · Screenshots: on failure · Video: retained on failure

## 🔍 Assertions

### Three levels for every API call

| Level | What | Where it comes from |
|---|---|---|
| **1. Script assertions** (top level) | Checks written in the test: `responseCode`, `message`, values at JSON paths | `expect(body).toHaveApiMessage(...)`, `toHaveValues({...})` |
| **2. Path validation** | Every baseline path exists in the response **with the recorded type** | `api/baselines/<name>.json → paths` |
| **3. Value assertion** | Key values in the baseline match (with `{{placeholders}}` from test data) | `api/baselines/<name>.json → values` |

Plus, automatically on every call (`BaseApi`): HTTP status and a **soft** response-time limit.

```ts
const body = await accountApi.getUserDetailByEmail(apiUser.email);

expect(body).toHaveValues({ "$.responseCode": 200, "$.user.email": apiUser.email });   // 1. script
expect(body).toMatchBaseline("userDetail", apiUser);                                    // 2 + 3. baseline
```

### Baselines — the source of truth (`api/baselines/*.json`)

```json
{
  "paths":  { "$.responseCode": "number", "$.user.id": "number", "$.user.email": "string" },
  "values": { "$.responseCode": 200, "$.user.email": "{{email}}" }
}
```

- **`paths`** — every leaf JSON path with its type (`string`, `number`, `boolean`, `null`, `array`; mixed types as `"string|null"`). Arrays use `[*]`. Path validation fails on a **missing** path or a **wrong type**.
- **`values`** — written by hand. `{{name}}` is replaced with the field `name` of the object passed to `toMatchBaseline(name, vars)`.
- Baselines are **never created or changed silently**: a missing file or empty `paths` fails the test. Generate or refresh paths only with `npm run baseline:update` (keeps `values`), then review the git diff and commit.

### Custom matchers — `assertions/`

Each matcher checks several things at once, records its rows for the rich report and, on failure, prints exactly what differs:

```
Error: expect(cartPage).toHaveCartProduct(expected)
Cart product "Blue Top" does not match:
    path      expected    actual
  ✓ name      "Blue Top"  "Blue Top"
  ✗ price     "Rs. 999"   "Rs. 500"
  ✓ quantity  "1"         "1"
```

| Matcher | Type | Checks |
|---|---|---|
| `await expect(cartPage).toHaveCartProduct({ name, price?, quantity?, total? })` | Web | The cart row exists and every field you pass matches |
| `await expect(productPage).toShowCompleteProductDetails()` | Web | All detail fields filled in; price is `Rs. <number>` |
| `await expect(checkoutPage).toShowAddressOf(user)` | Web | Delivery **and** billing blocks contain every address field |
| `expect(body).toHaveResponseCode(200)` | API | `$.responseCode` |
| `expect(body).toHaveApiMessage(405, "…")` | API | `$.responseCode` and `$.message` |
| `expect(body).toHaveValues({ "$.path": value })` | API | Values at any JSON paths |
| `expect(products).toAllMatchSearchTerm("top")` | API | Non-empty; one row per product |
| `expect(body).toMatchBaseline("name", vars?)` | API | Path validation + value assertion |

Web matchers retry until the page settles (up to the expect timeout). Use `expect.soft` when one test checks several independent things (e.g. two cart rows in TC012) so one run reports every failure.

## 🧩 Design Rules

| Where | What goes there |
|---|---|
| `pages/BasePage.ts` | Anything **two or more pages** use on the same element (footer, scrolling, `nth()`, `readText()`) |
| `pages/<Page>.ts` | Elements and actions of **that page only** |
| `flows/` | Journeys that cross **several pages** (register, checkout & pay) |
| `api/` | One client per API area; shared request logic in `BaseApi`; response types in `api/responses.ts` |
| `data-factory/` | Random test data — never hardcode users or cards in specs |
| `assertions/` | Custom `expect` matchers — add one when the same multi-field check appears in 2+ tests |
| `api/baselines/` | Expected response paths + values per API |
| `reporting/` | Rich report: recorder (during tests) + reporter (after the run) |
| `types/` | Interfaces, one per file |
| `config/urls.ts` | Every URL and API endpoint — no URL strings in specs or clients |

Conventions:
- Specs import `{ test, expect }` from `fixtures/pomFixture.ts`, never from `@playwright/test`.
- Each spec has a short header comment listing its test cases.
- Each `test.describe` carries an area tag (`{ tag: "@login" }`); each test name starts with `@regression TCxxx`.
- Comments use `/** … */` (JSDoc) for classes and methods, `/* … */` for inline notes.

## 🧬 Fixtures, Flows & Factories

### Fixture — `fixtures/pomFixture.ts`

Specs ask for what they need; the fixture builds it:

```ts
import { test, expect } from "../fixtures/pomFixture";

test("@regression TC015 - Place Order: Register before Checkout", async ({ accountFlow, orderFlow, registerUser }) => {
  await accountFlow.register(registerUser);
  await orderFlow.addProductAndCheckout(1);
  await orderFlow.placeOrderAndPay(registerUser.name);
});
```

| Fixture | Type | Notes |
|---|---|---|
| `homePage`, `loginPage`, `signupPage`, `confirmationPage`, `contactUsPage`, `productPage`, `cartPage`, `checkoutPage`, `paymentPage` | Page Objects | Created only if the test asks for them |
| `accountFlow` | `AccountFlow` | **Deletes every account it created after the test — even when the test fails** |
| `orderFlow` | `OrderFlow` | Product → cart → checkout → payment |
| `productsApi`, `brandsApi` | API clients | Use Playwright's `request` — no browser |
| `accountApi` | `AccountApi` | **Deletes every account it created after the test** |
| `apiUser` | `RegisterUser` | An account already created through the API |
| `registerUser` | `RegisterUser` | Fresh user per test with a unique email |

### Factories — `data-factory/`

Every factory has `create(overrides?)`, so a test can pin any field:

```ts
const user = RegisterUserFactory.create({ title: "Mrs", country: "United States" });
const card = PaymentFactory.create({ nameOnCard: user.name });
```

`RegisterUserFactory` generates `qa.{timestamp}.{random}@test.com`, so parallel runs never hit **"Email Address already exist!"**.

## ➕ Adding Tests

**New UI test in an existing area** — add a `test(...)` inside the spec's `test.describe`; it inherits the area tag.

**New UI area**
1. Page Object in `pages/` extending `BasePage`.
2. Register it in `fixtures/pomFixture.ts`.
3. Spec in `tests/web/` with `test.describe("…", { tag: "@area" }, …)`.
4. Add `"test:area": "playwright test --grep @area"` to `package.json`.

**New API**
1. Endpoint in `config/urls.ts → API_ENDPOINTS`.
2. Response type in `api/responses.ts`.
3. Method in a client in `api/` (extending `BaseApi`) calling `this.send<Type>(method, endpoint, { form | params })`.
4. Baseline `api/baselines/<name>.json` with `"values"` to check, add `expect(body).toMatchBaseline("<name>")` to the test, then run `npm run baseline:update` to fill `"paths"`.
5. Register a new client in `fixtures/pomFixture.ts`.
6. Spec in `tests/api/` tagged `@api`.

## 🧾 Latest Refactor

- ✅ Removed unused files: planning docs, duplicate Jenkinsfile, Jenkins job XML/bat files (one contained credentials), unused scripts, `models/GuestDetails.ts`, `test-data/userData.ts`.
- ✅ Renamed pages to match class names: `HomePage.ts`, `LoginPage.ts`, `SignupPage.ts`, `ConfirmationPage.ts`; `Jenkinsfile.phase1` → `Jenkinsfile`.
- ✅ Removed duplicate `AuthPage` — TC014 now uses the shared signup pages.
- ✅ Added `flows/` (`AccountFlow`, `OrderFlow`) and automatic account cleanup in the fixture.
- ✅ Added `PaymentFactory`; all factories accept overrides.
- ✅ Moved interfaces out of pages into `types/`.
- ✅ Shared helpers (`scrollToBottom`, `scrollToTop`, `nth`, `readText`) moved into `BasePage`; removed unused/duplicate methods.
- ✅ Stable login locators (`data-qa`), JSDoc comments everywhere.
- ✅ Area tags + npm scripts; dynamic run settings (`PARALLEL`, `WORKERS`, `RETRIES`, `PLATFORM`, `BROWSER`, `HEADLESS`).
- ✅ UI specs moved to `tests/web/`; browser projects run only `tests/web/`, the `api` project only `tests/api/`.
- ✅ Rich assertions: custom web + API matchers with ✓/✗ tables; 3 API levels (script → path validation → value assertion) with baselines.
- ✅ Rich HTML report (`rich-report/`) with API request cards, assertion tables, filters, search, insights and dark mode.
- ✅ Automated all 14 APIs with baseline validation (typed paths + values), report attachments, data-driven search and automatic account cleanup.
- ✅ Fixed tsconfig for current TypeScript; added `npm run typecheck`.

---
<p align="center">⭐ If this framework helped you, consider starring the repo!</p>
