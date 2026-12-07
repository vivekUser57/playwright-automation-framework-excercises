import { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { ProductDetails } from "../types/ProductDetails";
import { ProductCardInfo } from "../types/ProductCardInfo";
import { ReviewPayload } from "../types/ReviewPayload";

/**
 * Products listing + product detail page.
 *
 * Covers search, category/brand sidebars, add-to-cart (listing and detail)
 * and the product review form.
 */
export class ProductPage extends BasePage {
  /**
   * Listing page.
   */
  readonly productsLink: Locator;
  readonly allProductsHeading: Locator;
  readonly viewProductLinks: Locator;
  readonly productCards: Locator;
  readonly continueShoppingButton: Locator;

  /**
   * Product detail page.
   */
  readonly productName: Locator;
  readonly productCategory: Locator;
  readonly productPrice: Locator;
  readonly productAvailability: Locator;
  readonly productCondition: Locator;
  readonly productBrand: Locator;
  readonly quantityInput: Locator;
  readonly addToCartButton: Locator;
  readonly viewCartLink: Locator;

  /**
   * Search.
   */
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly searchedProductsHeading: Locator;
  readonly searchedProductNames: Locator;

  /**
   * Category and brand sidebars. Every /category_products and
   * /brand_products landing page shares the same centered H2 title.
   */
  readonly categoriesHeading: Locator;
  readonly brandsHeading: Locator;
  readonly brandLinks: Locator;
  readonly categoryPageHeading: Locator;

  /**
   * Review form on the product detail page.
   */
  readonly writeYourReviewHeading: Locator;
  readonly reviewNameInput: Locator;
  readonly reviewEmailInput: Locator;
  readonly reviewTextarea: Locator;
  readonly reviewSubmitButton: Locator;
  readonly reviewSuccessMessage: Locator;

  constructor(page: Page) {
    super(page);

    this.productsLink = page.getByRole("link", { name: " Products" });
    this.allProductsHeading = page.getByRole("heading", { name: "All Products" });
    this.viewProductLinks = page.locator("a").filter({ hasText: "View Product" });
    this.productCards = page.locator(".features_items .product-image-wrapper");
    this.continueShoppingButton = page.getByRole("button", { name: "Continue Shopping" });

    this.productName = page.locator(".product-information h2");
    this.productCategory = page.locator(".product-information p", { hasText: "Category" });
    this.productPrice = page.locator(".product-information span span");
    this.productAvailability = page.locator(".product-information p", { hasText: "Availability" });
    this.productCondition = page.locator(".product-information p", { hasText: "Condition" });
    this.productBrand = page.locator(".product-information p", { hasText: "Brand" });
    this.quantityInput = page.locator("#quantity");
    this.addToCartButton = page.locator(".product-information .cart");
    this.viewCartLink = page.getByRole("link", { name: "View Cart" });

    this.searchInput = page.locator("#search_product");
    this.searchButton = page.locator("#submit_search");
    this.searchedProductsHeading = page.getByRole("heading", { name: "Searched Products" });
    this.searchedProductNames = page.locator(".productinfo p");

    this.categoriesHeading = page.getByRole("heading", { name: "Category" });
    this.brandsHeading = page.getByRole("heading", { name: "Brands" });
    this.brandLinks = page.locator(".brands_products a[href^='/brand_products/']");
    this.categoryPageHeading = page.locator("h2.title.text-center");

    this.writeYourReviewHeading = page.getByRole("link", { name: /write your review/i });
    this.reviewNameInput = page.locator("#name");
    this.reviewEmailInput = page.locator("#email");
    this.reviewTextarea = page.locator("#review");
    this.reviewSubmitButton = page.locator("#button-review");
    this.reviewSuccessMessage = page.getByText(/thank you for your review/i);
  }

  /* ───────────────────────── Listing page ───────────────────────── */

  /**
   * Clicks the navbar "Products" link.
   */
  async openProducts(): Promise<void> {
    await this.productsLink.click();
  }

  /**
   * Opens the detail page of a product from the listing.
   *
   * @param position - 1-based position on the listing page.
   */
  async openProduct(position: number): Promise<void> {
    await this.nth(this.viewProductLinks, position).click();
  }

  /**
   * Reads the visible name and price of a listing card.
   * The name is taken from the <p> tag's own text nodes only,
   * ignoring any nested element text.
   *
   * @param position - 1-based position on the listing page.
   */
  async getProductCardInfo(position: number): Promise<ProductCardInfo> {
    const card = this.nth(this.productCards, position);
    const name = await card.locator(".productinfo p").evaluate((el) =>
      Array.from(el.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent?.trim())
        .filter(Boolean)
        .join(" "),
    );
    return {
      name: name.trim() || null,
      price: await this.readText(card.locator(".productinfo h2")),
    };
  }

  /**
   * Hovers a listing card and clicks its overlay "Add to cart",
   * then waits for the confirmation modal.
   *
   * @param position - 1-based position on the listing page.
   */
  async addProductToCart(position: number): Promise<void> {
    const card = this.nth(this.productCards, position);
    await card.waitFor({ state: "visible", timeout: 10_000 });
    await card.scrollIntoViewIfNeeded();
    await card.hover();
    const addButton = card.locator(".overlay-content a.add-to-cart");
    await addButton.waitFor({ state: "visible", timeout: 10_000 });
    await addButton.click();
    await this.continueShoppingButton.waitFor({ state: "visible", timeout: 10_000 });
  }

  /**
   * Closes the add-to-cart modal with "Continue Shopping".
   */
  async clickContinueShopping(): Promise<void> {
    await this.continueShoppingButton.click();
    await this.page.locator(".modal-backdrop").waitFor({ state: "hidden", timeout: 10_000 });
  }

  /* ───────────────────────── Search ───────────────────────── */

  /**
   * Types a search term and submits the search.
   *
   * @param searchText - Text to search for.
   */
  async searchProduct(searchText: string): Promise<void> {
    await this.searchInput.fill(searchText);
    await this.searchButton.click();
  }

  /**
   * @returns The trimmed names of all products in the search results.
   */
  async getSearchedProducts(): Promise<string[]> {
    const products = await this.searchedProductNames.allTextContents();
    return products.map((p) => p.trim());
  }

  /**
   * Asserts that at least half of the search results contain the search text.
   *
   * @param searchText - The text that was searched for.
   * @throws When there are no results or too few matches.
   */
  async verifyAverageSearchResult(searchText: string): Promise<void> {
    const products = await this.getSearchedProducts();
    if (products.length === 0) throw new Error("No products found after search.");

    const expectedMatchCount = Math.floor(products.length / 2);
    const matching = products.filter((p) =>
      p.toLowerCase().includes(searchText.toLowerCase()),
    );

    if (matching.length < expectedMatchCount) {
      throw new Error(
        `Expected at least ${expectedMatchCount} of ${products.length} products to contain "${searchText}", but found only ${matching.length}`,
      );
    }
  }

  /**
   * Adds every product in the search results to the cart.
   *
   * @returns The names of the added products, for later cart assertions.
   */
  async addAllSearchedProductsToCart(): Promise<string[]> {
    await this.productCards.first().waitFor({ state: "visible", timeout: 10_000 });
    const total = await this.productCards.count();

    const names: string[] = [];
    for (let position = 1; position <= total; position++) {
      const info = await this.getProductCardInfo(position);
      if (info.name) names.push(info.name);
      await this.addProductToCart(position);
      await this.clickContinueShopping();
    }
    return names;
  }

  /* ───────────────────────── Product detail page ───────────────────────── */

  /**
   * Reads every field of the product information panel.
   * "Label:" prefixes (e.g. "Brand: Polo") are stripped.
   */
  async getProductDetails(): Promise<ProductDetails> {
    return {
      name: await this.readText(this.productName),
      category: await this.readText(this.productCategory, "Category"),
      price: await this.readText(this.productPrice),
      availability: await this.readText(this.productAvailability, "Availability"),
      condition: await this.readText(this.productCondition, "Condition"),
      brand: await this.readText(this.productBrand, "Brand"),
    };
  }

  /**
   * Sets the quantity input on the detail page.
   *
   * @param quantity - Number of items.
   */
  async setQuantity(quantity: number): Promise<void> {
    await this.quantityInput.fill(quantity.toString());
  }

  /**
   * Clicks "Add to cart" on the detail page.
   */
  async addCurrentProductToCart(): Promise<void> {
    await this.addToCartButton.click();
  }

  /**
   * Clicks "View Cart" in the add-to-cart modal.
   */
  async openViewCart(): Promise<void> {
    await this.viewCartLink.click();
  }

  /**
   * Fills and submits the "Write Your Review" form.
   *
   * @param payload - Reviewer name, email and review text.
   */
  async submitReview(payload: ReviewPayload): Promise<void> {
    await this.reviewNameInput.fill(payload.name);
    await this.reviewEmailInput.fill(payload.email);
    await this.reviewTextarea.fill(payload.review);
    await this.reviewSubmitButton.click();
  }

  /* ───────────────────────── Sidebars ───────────────────────── */

  /**
   * Expands a main category and clicks one of its subcategories.
   * Uses href-based selectors because the expander link also renders
   * a badge icon, so exact role-name matching would fail.
   *
   * @param main - Main category, e.g. "Women".
   * @param sub - Subcategory, e.g. "Dress".
   */
  async openSubcategory(main: string, sub: string): Promise<void> {
    const expander = this.page.locator(`a[href='#${main}']`);
    await expander.scrollIntoViewIfNeeded();
    await expander.click();
    await this.page.locator(`#${main} .panel-body`).getByRole("link", { name: sub }).click();
  }

  /**
   * Clicks a brand in the sidebar. Matches loosely because the label
   * is prefixed with a product count, e.g. "(6) Polo".
   *
   * @param name - Brand name, e.g. "Polo".
   */
  async openBrand(name: string): Promise<void> {
    await this.brandLinks
      .filter({ hasText: new RegExp(`\\b${name}\\b`, "i") })
      .first()
      .click();
  }
}
