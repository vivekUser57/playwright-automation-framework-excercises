import { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * "Signup / Login" page.
 *
 * Holds both forms rendered side by side:
 *   - the small "New User Signup!" form (name + email)
 *   - the "Login to your account" form
 */
export class LoginPage extends BasePage {
  readonly newUserSignupHeading: Locator;
  readonly loginToYourAccountHeading: Locator;

  /**
   * Signup mini-form (name + email only).
   */
  readonly signupNameInput: Locator;
  readonly signupEmailInput: Locator;
  readonly signupButton: Locator;

  /**
   * Login form.
   */
  readonly loginEmailInput: Locator;
  readonly loginPasswordInput: Locator;
  readonly loginButton: Locator;

  /**
   * Error messages.
   */
  readonly loginErrorMessage: Locator;
  readonly emailAlreadyExistsMessage: Locator;

  constructor(page: Page) {
    super(page);

    this.newUserSignupHeading = page.getByText("New User Signup!", { exact: true });
    this.loginToYourAccountHeading = page.getByText("Login to your account", { exact: true });

    this.signupNameInput = page.locator('[data-qa="signup-name"]');
    this.signupEmailInput = page.locator('[data-qa="signup-email"]');
    this.signupButton = page.locator('[data-qa="signup-button"]');

    this.loginEmailInput = page.locator('[data-qa="login-email"]');
    this.loginPasswordInput = page.locator('[data-qa="login-password"]');
    this.loginButton = page.locator('[data-qa="login-button"]');

    this.loginErrorMessage = page.getByText("Your email or password is incorrect!");
    this.emailAlreadyExistsMessage = page.getByText("Email Address already exist!");
  }

  /**
   * Fills the "New User Signup!" mini-form and submits it,
   * which opens the full account-information form.
   *
   * @param name - Display name.
   * @param email - Email address (must be unique on the site).
   */
  async startSignup(name: string, email: string): Promise<void> {
    await this.signupNameInput.fill(name);
    await this.signupEmailInput.fill(email);
    await this.signupButton.click();
  }

  /**
   * Fills and submits the "Login to your account" form.
   *
   * @param email - Account email.
   * @param password - Account password.
   */
  async login(email: string, password: string): Promise<void> {
    await this.loginEmailInput.fill(email);
    await this.loginPasswordInput.fill(password);
    await this.loginButton.click();
  }
}
