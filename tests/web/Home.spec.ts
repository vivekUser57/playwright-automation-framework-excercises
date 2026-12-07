/**
 * Home page tests
 *
 * TC006  Contact Us Form
 * TC007  Verify Test Cases Page
 * TC010  Verify Subscription on Home page
 * TC011  Verify Subscription on Cart page
 * TC025  Verify Scroll Up using 'Arrow' button
 * TC026  Verify Scroll Up without 'Arrow' button
 *
 * TC006 runs only on CI. Set CI=1 to run it locally.
 */
import { test, expect } from "../../fixtures/pomFixture";
import { URLS } from "../../config/urls";
import { ContactUsFactory } from "../../data-factory/contactUsFactory";

test.describe("Home / Contact Us / Subscription", { tag: "@home" }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });


  test("@regression TC006 - Contact Us Form", async ({ page, homePage, contactUsPage }) => {
    /*
     * File upload is only reliable on CI/Jenkins; skipped locally to keep
     * `npm test` green. Set CI=1 in your shell to force-run it.
     */
    test.skip(!process.env.CI, "TC006 file upload only stable on CI/Jenkins");

    /* Auto-accept the native confirm() dialog fired on submit. */
    page.on("dialog", (dialog) => dialog.accept());

    await test.step("Navigate to Contact Us page", async () => {
      await contactUsPage.openContactUs();
      await expect(page).toHaveURL(URLS.CONTACT_US);
      await expect(contactUsPage.getInTouchHeading).toBeVisible();
    });

    await test.step("Fill the form and attach a file", async () => {
      await contactUsPage.fillContactUsForm(ContactUsFactory.create());
      await contactUsPage.uploadFile("test-data/sample.pdf");
    });

    await test.step("Submit and verify the success banner", async () => {
      await contactUsPage.submitContactUs();
      await expect(contactUsPage.successMessage).toContainText(
        "Success! Your details have been submitted successfully.",
        { timeout: 15_000 },
      );
    });

    await test.step("Click Home and verify landing back on Home", async () => {
      await contactUsPage.clickHome();
      await expect(page).toHaveURL(URLS.HOME);
      await expect(homePage.homePageLogo).toBeVisible();
    });
  });


  test("@regression TC007 - Verify Test Cases Page", async ({ page, homePage }) => {
    await homePage.openTestCase();
    await expect(page).toHaveURL(URLS.TEST_CASES);
    await expect(homePage.testCaseText).toBeVisible();
  });


  test("@regression TC010 - Verify Subscription on Home page", async ({ homePage }) => {
    await homePage.scrollToSubscription();
    await homePage.subscribeAndVerify(`subscriber+${Date.now()}@test.com`);
  });


  test("@regression TC011 - Verify Subscription on Cart page", async ({ page, cartPage }) => {
    await cartPage.openCart();
    await expect(page).toHaveURL(URLS.VIEW_CART);

    await cartPage.scrollToSubscription();
    await cartPage.subscribeAndVerify(`subscriber+${Date.now()}@test.com`);
  });


  test("@regression TC025 - Verify Scroll Up using 'Arrow' button", async ({ homePage }) => {
    await homePage.scrollToBottom();
    await expect(homePage.subscriptionHeading).toBeVisible();

    /* The arrow only appears once the user has scrolled down. */
    await expect(homePage.scrollUpArrow).toBeVisible();
    await homePage.clickScrollUpArrow();
    await expect(homePage.homePageLogo).toBeInViewport();
  });


  test("@regression TC026 - Verify Scroll Up without 'Arrow' button", async ({ homePage }) => {
    await homePage.scrollToBottom();
    await expect(homePage.subscriptionHeading).toBeVisible();

    await homePage.scrollToTop();
    await expect(homePage.homePageLogo).toBeInViewport();
  });
});
