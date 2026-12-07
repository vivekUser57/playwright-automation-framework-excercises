import { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { CartRow } from "../types/CartRow";

/**
 * View Cart page: cart rows, remove item, "Proceed To Checkout"
 * and the checkout modal shown to guests.
 */
export class CartPage extends BasePage {
  /**
   * Navbar "Cart" link, scoped to `.shop-menu` so it doesn't also match the
   * "View Cart" pop-up button or ad overlays that contain the word "Cart".
   */
  readonly cartLink: Locator;
  readonly cartRows: Locator;

  /**
   * Real markup is <a class="btn btn-default check_out">, not a role="button".
   */
  readonly proceedToCheckoutButton: Locator;

  /**
   * "Register / Login" link inside the checkout modal (guest users only).
   * Scoped to the modal so it doesn't collide with the navbar link.
   */
  readonly registerLoginLink: Locator;

  /**
   * Panel shown once the last row is removed.
   */
  readonly emptyCartMessage: Locator;

  constructor(page: Page) {
    super(page);

    this.cartLink = page.locator(".shop-menu a[href='/view_cart']");
    this.cartRows = page.locator("#cart_info_table tbody tr");
    this.proceedToCheckoutButton = page.locator("a.check_out");
    this.registerLoginLink = page
      .locator("#checkoutModal")
      .getByRole("link", { name: "Register / Login" });
    this.emptyCartMessage = page.locator("#empty_cart");
  }

  /**
   * Opens the cart via the navbar link.
   * Closes the add-to-cart modal first, because it intercepts clicks on the navbar.
   */
  async openCart(): Promise<void> {
    await this.dismissCartModal();
    await this.cartLink.scrollIntoViewIfNeeded();
    await this.cartLink.waitFor({ state: "visible", timeout: 10_000 });
    await this.cartLink.click();
  }

  /**
   * Clicks "Proceed To Checkout".
   */
  async proceedToCheckout(): Promise<void> {
    await this.proceedToCheckoutButton.click();
  }

  /**
   * Clicks "Register / Login" in the guest checkout modal.
   */
  async clickRegisterLogin(): Promise<void> {
    await this.registerLoginLink.click();
  }

  /**
   * Finds the cart row for a product. Matching is case-insensitive and
   * tolerant to whitespace differences between listing and cart.
   *
   * @param productName - Product name as shown on the listing page.
   */
  getRowByProductName(productName: string): Locator {
    const pattern = productName.trim().replace(/\s+/g, "\\s+");
    return this.cartRows.filter({ hasText: new RegExp(pattern, "i") });
  }

  /**
   * Reads every column of a cart row.
   *
   * @param productName - Product name as shown on the listing page.
   */
  async getCartRowDetails(productName: string): Promise<CartRow> {
    const row = this.getRowByProductName(productName);
    return {
      name: await this.readText(row.locator(".cart_description h4 a")),
      category: await this.readText(row.locator(".cart_description p")),
      price: await this.readText(row.locator(".cart_price p")),
      quantity: await this.readText(row.locator(".cart_quantity button")),
      total: await this.readText(row.locator(".cart_total_price")),
    };
  }

  /**
   * Clicks the delete (×) icon on a product row and waits for it to disappear.
   *
   * @param productName - Product name as shown on the listing page.
   */
  async removeProduct(productName: string): Promise<void> {
    const row = this.getRowByProductName(productName);
    await row.locator(".cart_quantity_delete").click();
    await row.waitFor({ state: "detached", timeout: 10_000 }).catch(() => {});
  }

  /**
   * Closes the add-to-cart confirmation modal if it is open.
   */
  private async dismissCartModal(): Promise<void> {
    const modal = this.page.locator("#cartModal.show");
    if (await modal.isVisible().catch(() => false)) {
      await modal
        .getByRole("button", { name: "Continue Shopping" })
        .click({ timeout: 5_000 })
        .catch(() => {});
      await modal.waitFor({ state: "hidden", timeout: 5_000 }).catch(() => {});
    }
  }
}
