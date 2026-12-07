import { expect } from "@playwright/test";
import { HomePage } from "../pages/HomePage";
import { LoginPage } from "../pages/LoginPage";
import { SignupPage } from "../pages/SignupPage";
import { ConfirmationPage } from "../pages/ConfirmationPage";
import { RegisterUser } from "../types/RegisterUser";

/**
 * Multi-page account journeys: register, login, delete.
 *
 * Remembers the account it created, so the `accountFlow` fixture can
 * delete it automatically after the test — even when the test fails.
 */
export class AccountFlow {
  private createdUser?: RegisterUser;

  constructor(
    private readonly homePage: HomePage,
    private readonly loginPage: LoginPage,
    private readonly signupPage: SignupPage,
    private readonly confirmationPage: ConfirmationPage,
  ) {}

  /**
   * Opens "Signup / Login" from the navbar and registers a new user.
   *
   * @param user - Registration data, usually the `registerUser` fixture.
   */
  async register(user: RegisterUser): Promise<void> {
    await this.homePage.openLoginPage();
    await expect(this.loginPage.newUserSignupHeading).toBeVisible();
    await this.registerFromLoginPage(user);
  }

  /**
   * Registers a new user when the browser is already on the
   * "Signup / Login" page (e.g. after the checkout "Register / Login" modal).
   * Ends logged in, on the home page.
   *
   * @param user - Registration data, usually the `registerUser` fixture.
   */
  async registerFromLoginPage(user: RegisterUser): Promise<void> {
    await this.loginPage.startSignup(user.name, user.email);
    await this.signupPage.verifyPrefilledInformation(user);
    await this.signupPage.fillAccountInformation(user);
    await expect(this.confirmationPage.accountCreatedMessage).toBeVisible();
    this.createdUser = user;
    await this.confirmationPage.continue();
    await expect(this.homePage.loggedInUserLabel).toContainText(user.name);
  }

  /**
   * Opens "Signup / Login" from the navbar and logs in.
   *
   * @param user - An already registered user.
   */
  async login(user: RegisterUser): Promise<void> {
    await this.homePage.openLoginPage();
    await this.loginPage.login(user.email, user.password);
    await expect(this.homePage.loggedInUserLabel).toContainText(user.name);
  }

  /**
   * Deletes the logged-in account and asserts the "Account Deleted!" screen.
   */
  async deleteAccount(): Promise<void> {
    await this.homePage.deleteAccount();
    await expect(this.confirmationPage.accountDeletedMessage).toBeVisible();
    this.createdUser = undefined;
    await this.confirmationPage.continue();
  }

  /**
   * Deletes the account created by this flow, if it still exists.
   * Logs back in first when the test ended logged out.
   * Best-effort: a cleanup failure is logged, not thrown.
   */
  async cleanup(): Promise<void> {
    const user = this.createdUser;
    if (!user) return;
    try {
      await this.homePage.open();
      if (!(await this.homePage.loggedInUserLabel.isVisible())) {
        await this.login(user);
      }
      await this.deleteAccount();
    } catch (error) {
      console.warn(`Cleanup: could not delete account ${user.email}`, error);
    }
  }
}
