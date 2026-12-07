import { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { ContactUsDetails } from "../types/ContactUsDetails";

/**
 * Contact Us page: form fields, file upload, submit and the success banner.
 */
export class ContactUsPage extends BasePage {
  readonly contactUsLink: Locator;
  readonly getInTouchHeading: Locator;
  readonly nameTextbox: Locator;
  readonly emailTextbox: Locator;
  readonly subjectTextbox: Locator;
  readonly messageTextbox: Locator;
  readonly uploadFileInput: Locator;
  readonly submitButton: Locator;
  readonly successMessage: Locator;

  /**
   * Orange "Home" button rendered after a successful submission.
   */
  readonly homeButton: Locator;

  constructor(page: Page) {
    super(page);

    this.contactUsLink = page.getByRole("link", { name: "Contact us" });
    this.getInTouchHeading = page.getByRole("heading", { name: "Get In Touch" });

    this.nameTextbox = page.getByRole("textbox", { name: "Name" });
    this.emailTextbox = page.locator("input[name='email']");
    this.subjectTextbox = page.getByRole("textbox", { name: "Subject" });
    this.messageTextbox = page.getByRole("textbox", { name: "Your Message Here" });
    this.uploadFileInput = page.locator("input[name='upload_file']");
    this.submitButton = page.locator("[name='submit']");

    this.successMessage = page
      .locator("div")
      .filter({ hasText: "Success! Your details have been submitted successfully." })
      .first();
    this.homeButton = page.locator("a.btn-success", { hasText: "Home" });
  }

  /**
   * Clicks the navbar "Contact us" link.
   */
  async openContactUs(): Promise<void> {
    await this.contactUsLink.click();
  }

  /**
   * Fills name, email, subject and message.
   *
   * @param details - Form data, usually from `ContactUsFactory`.
   */
  async fillContactUsForm(details: ContactUsDetails): Promise<void> {
    await this.nameTextbox.waitFor({ state: "visible" });
    await this.nameTextbox.fill(details.name);
    await this.emailTextbox.fill(details.email);
    await this.subjectTextbox.fill(details.subject);
    await this.messageTextbox.fill(details.message);
  }

  /**
   * Attaches a file to the upload input.
   *
   * @param filePath - Path relative to the project root.
   */
  async uploadFile(filePath: string): Promise<void> {
    await this.uploadFileInput.setInputFiles(filePath);
  }

  /**
   * Clicks "Submit". The site fires a native confirm() dialog,
   * so the test must register a dialog handler beforehand.
   */
  async submitContactUs(): Promise<void> {
    await this.submitButton.click();
  }

  /**
   * Clicks the "Home" button shown after a successful submission.
   */
  async clickHome(): Promise<void> {
    await this.homeButton.click();
  }
}
