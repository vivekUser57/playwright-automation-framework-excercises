/**
 * Style tests (colours and fonts)
 *
 * STY01  Verify colours on header and home page
 * STY02  Verify fonts on header and home page
 *
 * Expected values are the site's design values. Each property appears in the
 * rich report as a row with Expected / Actual / Status.
 */
import { test, expect } from "../../fixtures/pomFixture";

test.describe("Styles", { tag: "@style" }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });


  test("@regression STY01 - Verify colours on header and home page", async ({ homePage }) => {
    await test.step("Header navigation colours", async () => {
      await expect.soft(homePage.navHomeLink).toHaveStyles({ color: "#FFA500" }, { name: "Nav link: Home (active)" });
      await expect.soft(homePage.navProductsLink).toHaveStyles({ color: "#696763" }, { name: "Nav link: Products" });
    });

    await test.step("Home page section colours", async () => {
      await expect.soft(homePage.featuresItemsHeading).toHaveStyles({ color: "#FE980F" }, { name: "Features Items title" });
      await expect.soft(homePage.categoryHeading).toHaveStyles({ color: "#FE980F" }, { name: "Category title" });
      await expect.soft(homePage.firstProductPrice).toHaveStyles({ color: "#FE980F" }, { name: "Product price" });
      await expect.soft(homePage.firstAddToCartButton).toHaveStyles(
        { color: "#696763", "background-color": "#F5F5ED" },
        { name: "Add to cart button" },
      );
    });

    await test.step("Footer colours", async () => {
      await homePage.scrollToSubscription();
      await expect.soft(homePage.subscriptionHeading).toHaveStyles({ color: "#666663" }, { name: "Subscription title" });
    });
  });


  test("@regression STY02 - Verify fonts on header and home page", async ({ homePage }) => {
    await test.step("Header navigation fonts", async () => {
      await expect.soft(homePage.navHomeLink).toHaveStyles(
        { "font-family": "Roboto, sans-serif", "font-size": "14px", "font-weight": "300" },
        { name: "Nav link: Home" },
      );
    });

    await test.step("Carousel fonts", async () => {
      await expect.soft(homePage.carouselTitle).toHaveStyles(
        { "font-family": "abel", "font-size": "48px", "font-weight": "500" },
        { name: "Carousel title" },
      );
      await expect.soft(homePage.carouselSubtitle).toHaveStyles(
        { "font-family": "Roboto, sans-serif", "font-size": "28px", "font-weight": "700" },
        { name: "Carousel subtitle" },
      );
    });

    await test.step("Section title and price fonts", async () => {
      await expect.soft(homePage.featuresItemsHeading).toHaveStyles(
        { "font-family": "Roboto, sans-serif", "font-size": "18px", "font-weight": "700", "text-transform": "uppercase" },
        { name: "Features Items title" },
      );
      await expect.soft(homePage.firstProductPrice).toHaveStyles(
        { "font-family": "Roboto, sans-serif", "font-size": "24px", "font-weight": "700" },
        { name: "Product price" },
      );
    });
  });
});
