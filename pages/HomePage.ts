import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { URLS } from "../config/urls";

/**
 * Home page + top navbar.
 *
 * The navbar is reachable from every page, so its links live here
 * (it is not a separate POM). Also owns the "Recommended items" band
 * and the scroll-up arrow.
 */
export class HomePage extends BasePage {
  readonly homePageLogo: Locator;

  /**
   * Navbar links.
   */
  readonly signupLoginLink: Locator;
  readonly logoutLink: Locator;
  readonly deleteAccountLink: Locator;
  readonly testCaseLink: Locator;

  /**
   * Navbar entry that reads "Logged in as <name>".
   */
  readonly loggedInUserLabel: Locator;

  /**
   * H2 title of the Test Cases page.
   */
  readonly testCaseText: Locator;

  /**
   * "Recommended items" band near the bottom of the home page.
   */
  readonly recommendedItemsHeading: Locator;
  readonly recommendedProductCards: Locator;
  readonly recommendedAddToCartLinks: Locator;

  /**
   * Scroll-to-top arrow that appears once the user scrolls down.
   */
  readonly scrollUpArrow: Locator;

  /**
   * Elements whose colours and fonts are checked by the style tests.
   */
  readonly navHomeLink: Locator;
  readonly navProductsLink: Locator;
  readonly carouselTitle: Locator;
  readonly carouselSubtitle: Locator;
  readonly featuresItemsHeading: Locator;
  readonly categoryHeading: Locator;
  readonly firstProductPrice: Locator;
  readonly firstAddToCartButton: Locator;

  constructor(page: Page) {
    super(page);

    this.homePageLogo = page.locator("img[alt='Website for automation practice']");

    this.signupLoginLink = page.getByRole("link", { name: "Signup / Login" });
    this.logoutLink = page.getByRole("link", { name: "Logout" });
    this.deleteAccountLink = page.getByRole("link", { name: "Delete Account" });
    /*
     * Scoped by href: the home page has two "Test Cases" links (navbar + CTA),
     * so a role-based match would trip strict mode.
     */
    this.testCaseLink = page.locator(".shop-menu a[href='/test_cases']");
    this.loggedInUserLabel = page.locator("a").filter({ hasText: /Logged in as/i });

    /*
     * Match only the H2 title — the page also has an <h5> subtitle and many
     * <h4 class="panel-title"> rows containing "Test Case".
     */
    this.testCaseText = page.getByRole("heading", { level: 2, name: "Test Cases" });

    this.recommendedItemsHeading = page.getByRole("heading", { name: /recommended items/i });
    this.recommendedProductCards = page.locator(".recommended_items .product-image-wrapper");
    this.recommendedAddToCartLinks = page.locator(".recommended_items .productinfo a.add-to-cart");

    this.scrollUpArrow = page.locator("#scrollUp");

    this.navHomeLink = page.locator(".shop-menu a[href='/']");
    this.navProductsLink = page.locator(".shop-menu a[href='/products']");
    this.carouselTitle = page.locator("#slider-carousel h1").first();
    this.carouselSubtitle = page.locator("#slider-carousel h2").first();
    this.featuresItemsHeading = page.locator(".features_items h2.title");
    this.categoryHeading = page.locator(".left-sidebar h2").first();
    this.firstProductPrice = page.locator(".features_items .productinfo h2").first();
    this.firstAddToCartButton = page.locator(".features_items .productinfo a.add-to-cart").first();
  }

  /**
   * Opens the home page and asserts it loaded (URL + logo).
   */
  async open(): Promise<void> {
    await this.goto(URLS.HOME);
    await expect(this.page).toHaveURL(URLS.HOME);
    await expect(this.homePageLogo).toBeVisible();
  }

  /**
   * Clicks the navbar "Signup / Login" link.
   */
  async openLoginPage(): Promise<void> {
    await this.signupLoginLink.click();
  }

  /**
   * Clicks the navbar "Logout" link.
   */
  async logout(): Promise<void> {
    await this.logoutLink.click();
  }

  /**
   * Clicks the navbar "Delete Account" link.
   */
  async deleteAccount(): Promise<void> {
    await this.deleteAccountLink.click();
  }

  /**
   * Clicks the navbar "Test Cases" link.
   */
  async openTestCase(): Promise<void> {
    await this.testCaseLink.click();
  }

  /**
   * Clicks the scroll-up arrow (only visible after scrolling down).
   */
  async clickScrollUpArrow(): Promise<void> {
    await this.scrollUpArrow.click();
  }

  /**
   * Reads the name of a recommended item.
   *
   * @param position - 1-based position in the "Recommended items" band.
   */
  async getRecommendedItemName(position = 1): Promise<string> {
    const card = this.nth(this.recommendedProductCards, position);
    return (await this.readText(card.locator(".productinfo p"))) ?? "";
  }

  /**
   * Adds a recommended item to the cart via its "Add to cart" button.
   *
   * @param position - 1-based position in the "Recommended items" band.
   */
  async addRecommendedItemToCart(position = 1): Promise<void> {
    await this.recommendedItemsHeading.scrollIntoViewIfNeeded();
    await this.nth(this.recommendedProductCards, position).scrollIntoViewIfNeeded();
    await this.nth(this.recommendedAddToCartLinks, position).click();
  }
}
