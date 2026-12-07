import { Download, Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { PaymentDetails } from "../types/PaymentDetails";

/**
 * Payment page: card form, "Pay and Confirm Order", success banner
 * and the invoice download link.
 */
export class PaymentPage extends BasePage {
  readonly nameOnCardInput: Locator;
  readonly cardNumberInput: Locator;
  readonly cvcInput: Locator;
  readonly expiryMonthInput: Locator;
  readonly expiryYearInput: Locator;
  readonly payAndConfirmButton: Locator;

  /**
   * Post-payment banner: "Congratulations! Your order has been confirmed!"
   * (rendered inside a <b> tag — there is no #success_message on that page).
   */
  readonly orderSuccessMessage: Locator;
  readonly downloadInvoiceButton: Locator;

  constructor(page: Page) {
    super(page);
    this.nameOnCardInput = page.locator('input[name="name_on_card"]');
    this.cardNumberInput = page.locator('input[name="card_number"]');
    this.cvcInput = page.locator('input[name="cvc"]');
    this.expiryMonthInput = page.locator('input[name="expiry_month"]');
    this.expiryYearInput = page.locator('input[name="expiry_year"]');
    this.payAndConfirmButton = page.getByRole("button", { name: "Pay and Confirm Order" });

    this.orderSuccessMessage = page.getByText(/Congratulations!\s*Your order has been confirmed/i);
    this.downloadInvoiceButton = page.getByRole("link", { name: /download invoice/i });
  }

  /**
   * Fills every field of the card form.
   *
   * @param details - Card data, usually from `PaymentFactory`.
   */
  async fillPaymentDetails(details: PaymentDetails): Promise<void> {
    await this.nameOnCardInput.fill(details.nameOnCard);
    await this.cardNumberInput.fill(details.cardNumber);
    await this.cvcInput.fill(details.cvc);
    await this.expiryMonthInput.fill(details.expiryMonth);
    await this.expiryYearInput.fill(details.expiryYear);
  }

  /**
   * Clicks "Pay and Confirm Order".
   */
  async payAndConfirmOrder(): Promise<void> {
    await this.payAndConfirmButton.click();
  }

  /**
   * Clicks "Download Invoice" and waits for the browser download.
   *
   * @returns The Playwright download handle.
   */
  async downloadInvoice(): Promise<Download> {
    const [download] = await Promise.all([
      this.page.waitForEvent("download"),
      this.downloadInvoiceButton.click(),
    ]);
    return download;
  }
}
