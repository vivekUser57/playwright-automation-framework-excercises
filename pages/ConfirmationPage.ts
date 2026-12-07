import { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Shared "Account Created!" / "Account Deleted!" confirmation screens.
 */
export class ConfirmationPage extends BasePage {
  readonly accountCreatedMessage: Locator;
  readonly accountDeletedMessage: Locator;
  readonly continueButton: Locator;

  constructor(page: Page) {
    super(page);
    this.accountCreatedMessage = page.locator("b").filter({ hasText: /account created!/i });
    this.accountDeletedMessage = page.locator("b").filter({ hasText: /account deleted!/i });
    this.continueButton = page.getByRole("link", { name: "Continue" });
  }

  /**
   * Clicks "Continue" to leave the confirmation screen.
   */
  async continue(): Promise<void> {
    await this.continueButton.click();
  }
}
