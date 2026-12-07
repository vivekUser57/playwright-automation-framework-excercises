import { expect, Locator, Page } from "@playwright/test";

/**
 * Base class for every Page Object.
 *
 * Owns everything that is shared across pages:
 *   - the `page` reference
 *   - the footer subscription form (rendered on every page)
 *   - window scrolling helpers
 *   - small locator utilities used by child POMs
 */
export abstract class BasePage {
  protected readonly page: Page;

  /**
   * Footer / Subscription block.
   * NOTE: the site's DOM misspells the email id as "susbscribe_email" — keep it.
   */
  readonly subscriptionHeading: Locator;
  readonly subscriptionEmailInput: Locator;
  readonly subscriptionSubmitButton: Locator;
  readonly subscriptionSuccessMessage: Locator;

  constructor(page: Page) {
    this.page = page;

    this.subscriptionHeading = page.locator("h2", { hasText: "SUBSCRIPTION" });
    this.subscriptionEmailInput = page.locator("#susbscribe_email");
    this.subscriptionSubmitButton = page.locator("#subscribe");
    this.subscriptionSuccessMessage = page.getByText(
      "You have been successfully subscribed!",
    );
  }

  /**
   * Navigates to an absolute URL and waits for the DOM to be ready.
   *
   * @param url - Absolute URL, normally taken from `URLS`.
   */
  protected async goto(url: string): Promise<void> {
    await this.page.goto(url, { waitUntil: "domcontentloaded" });
  }

  /**
   * Scrolls the window to the very bottom of the page.
   */
  async scrollToBottom(): Promise<void> {
    await this.page.evaluate(() =>
      window.scrollTo(0, document.body.scrollHeight),
    );
  }

  /**
   * Scrolls the window back to the very top (without the scroll-up arrow).
   */
  async scrollToTop(): Promise<void> {
    await this.page.evaluate(() => window.scrollTo(0, 0));
  }

  /**
   * Brings the footer subscription block into view and asserts it is visible.
   *
   * The footer is lazily positioned, so we force-scroll to the bottom first —
   * `scrollIntoViewIfNeeded` alone can time out before the browser paints it.
   */
  async scrollToSubscription(): Promise<void> {
    await this.scrollToBottom();
    await this.subscriptionHeading.scrollIntoViewIfNeeded();
    await expect(this.subscriptionHeading).toBeVisible();
  }

  /**
   * Submits the footer subscription form and asserts the success banner.
   *
   * @param email - Email address to subscribe.
   */
  async subscribeAndVerify(email: string): Promise<void> {
    await this.subscriptionEmailInput.fill(email);
    await this.subscriptionSubmitButton.click();
    await expect(this.subscriptionSuccessMessage).toBeVisible();
  }

  /**
   * Returns the Nth element of a locator list using a 1-based index,
   * which matches how test cases describe items ("first product", ...).
   *
   * @param list - Locator that matches multiple elements.
   * @param position - 1-based position.
   * @throws When `position` is lower than 1.
   */
  protected nth(list: Locator, position: number): Locator {
    if (position < 1) {
      throw new Error(`position must be >= 1, received: ${position}`);
    }
    return list.nth(position - 1);
  }

  /**
   * Reads the trimmed text of a locator.
   *
   * @param locator - Element to read.
   * @param stripLabel - Optional "Label:" prefix to remove (e.g. "Brand").
   * @returns The text, or `null` when the element has no text.
   */
  protected async readText(
    locator: Locator,
    stripLabel?: string,
  ): Promise<string | null> {
    const text = (await locator.textContent())?.trim();
    if (!text) return null;
    return stripLabel
      ? text.replace(new RegExp(`^${stripLabel}:\\s*`, "i"), "")
      : text;
  }
}
