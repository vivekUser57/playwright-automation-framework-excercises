import { test as base, expect as baseExpect } from "@playwright/test";
import { HomePage } from "../pages/HomePage";
import { LoginPage } from "../pages/LoginPage";
import { SignupPage } from "../pages/SignupPage";
import { ConfirmationPage } from "../pages/ConfirmationPage";
import { ContactUsPage } from "../pages/ContactUsPage";
import { CartPage } from "../pages/CartPage";
import { ProductPage } from "../pages/ProductPage";
import { CheckoutPage } from "../pages/CheckoutPage";
import { PaymentPage } from "../pages/PaymentPage";
import { AccountFlow } from "../flows/AccountFlow";
import { OrderFlow } from "../flows/OrderFlow";
import { ProductsApi } from "../api/ProductsApi";
import { BrandsApi } from "../api/BrandsApi";
import { AccountApi } from "../api/AccountApi";
import { RegisterUser } from "../types/RegisterUser";
import { RegisterUserFactory } from "../data-factory/registerUserFactory";
import { webMatchers } from "../assertions/webMatchers";
import { apiMatchers } from "../assertions/apiMatchers";
import { flushRecording, recordTestData, startRecording } from "../reporting/recorder";

/**
 * Central Playwright fixture.
 *
 * Every spec imports `{ test, expect }` from here instead of
 * "@playwright/test", so that:
 *   - POMs and flows are injected per test (no `new` in specs)
 *   - a fresh RegisterUser (unique email) is available on demand
 *   - accounts created through `accountFlow` are deleted after the test
 *   - API clients use Playwright's `request` (no browser is opened)
 *   - `expect` includes the custom web + API matchers from assertions/
 *   - fixtures are lazy: unused POMs cost nothing
 */
type Fixtures = {
  homePage: HomePage;
  loginPage: LoginPage;
  signupPage: SignupPage;
  confirmationPage: ConfirmationPage;
  contactUsPage: ContactUsPage;
  cartPage: CartPage;
  productPage: ProductPage;
  checkoutPage: CheckoutPage;
  paymentPage: PaymentPage;
  accountFlow: AccountFlow;
  orderFlow: OrderFlow;
  productsApi: ProductsApi;
  brandsApi: BrandsApi;
  accountApi: AccountApi;
  apiUser: RegisterUser;
  registerUser: RegisterUser;
  _recorder: void;
};

export const test = base.extend<Fixtures>({
  homePage: async ({ page }, use) => use(new HomePage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  signupPage: async ({ page }, use) => use(new SignupPage(page)),
  confirmationPage: async ({ page }, use) => use(new ConfirmationPage(page)),
  contactUsPage: async ({ page }, use) => use(new ContactUsPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
  paymentPage: async ({ page }, use) => use(new PaymentPage(page)),

  /**
   * Account journeys. Teardown deletes any account the test created.
   */
  accountFlow: async ({ homePage, loginPage, signupPage, confirmationPage }, use) => {
    const flow = new AccountFlow(homePage, loginPage, signupPage, confirmationPage);
    await use(flow);
    await flow.cleanup();
  },

  /**
   * Shopping journeys: product → cart → checkout → payment.
   */
  orderFlow: async ({ page, productPage, cartPage, checkoutPage, paymentPage }, use) =>
    use(new OrderFlow(page, productPage, cartPage, checkoutPage, paymentPage)),

  /**
   * API clients.
   */
  productsApi: async ({ request }, use) => use(new ProductsApi(request)),
  brandsApi: async ({ request }, use) => use(new BrandsApi(request)),

  /**
   * Account API. Teardown deletes any account the test created.
   */
  accountApi: async ({ request }, use) => {
    const api = new AccountApi(request);
    await use(api);
    await api.cleanup();
  },

  /**
   * A user that already exists — created through the API before the test
   * and deleted after it (via the accountApi teardown).
   */
  apiUser: async ({ accountApi, registerUser }, use) => {
    const body = await accountApi.createAccount(registerUser);
    baseExpect(body.responseCode, `Setup: create account ${registerUser.email}`).toBe(201);
    await use(registerUser);
  },

  /**
   * Fresh user data per test (unique email each time).
   */
  registerUser: async ({ _recorder }, use) => {
    const user = RegisterUserFactory.create();
    recordTestData({ name: user.name, email: user.email, country: user.country });
    await use(user);
  },

  /**
   * Runs for every test: collects API calls, assertion rows and test data
   * for the rich HTML report (reporting/RichReporter.ts).
   */
  _recorder: [
    async ({}, use, testInfo) => {
      startRecording();
      await use();
      await flushRecording(testInfo);
    },
    { auto: true },
  ],
});

/**
 * Playwright's expect + custom matchers (see assertions/).
 */
export const expect = baseExpect.extend({ ...webMatchers, ...apiMatchers });
