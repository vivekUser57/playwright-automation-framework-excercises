import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Checkout page: address review, order summary, comment box and "Place Order".
 */
export class CheckoutPage extends BasePage {
  readonly addressDetailsHeading: Locator;
  readonly reviewOrderHeading: Locator;
  readonly commentTextArea: Locator;
  readonly placeOrderButton: Locator;

  /**
   * Address blocks rendered for the logged-in user.
   */
  readonly deliveryAddressBlock: Locator;
  readonly billingAddressBlock: Locator;

  constructor(page: Page) {
    super(page);
    this.addressDetailsHeading = page.getByRole("heading", { name: "Address Details" });
    this.reviewOrderHeading = page.getByRole("heading", { name: "Review Your Order" });
    this.commentTextArea = page.locator('textarea[name="message"]');
    this.placeOrderButton = page.getByRole("link", { name: "Place Order" });

    this.deliveryAddressBlock = page.locator("#address_delivery");
    this.billingAddressBlock = page.locator("#address_invoice");
  }

  /**
   * Asserts both "Address Details" and "Review Your Order" sections are visible.
   */
  async verifyAddressAndOrderVisible(): Promise<void> {
    await expect(this.addressDetailsHeading).toBeVisible();
    await expect(this.reviewOrderHeading).toBeVisible();
  }

  /**
   * Types a free-text comment for the order.
   *
   * @param comment - Comment text.
   */
  async enterComment(comment: string): Promise<void> {
    await this.commentTextArea.fill(comment);
  }

  /**
   * Clicks "Place Order", which opens the payment page.
   */
  async placeOrder(): Promise<void> {
    await this.placeOrderButton.click();
  }

  /**
   * @returns The trimmed text of the delivery address block.
   */
  async getDeliveryAddressText(): Promise<string> {
    return (await this.deliveryAddressBlock.innerText()).trim();
  }

  /**
   * @returns The trimmed text of the billing address block.
   */
  async getBillingAddressText(): Promise<string> {
    return (await this.billingAddressBlock.innerText()).trim();
  }
}
