/**
 * Login tests
 *
 * TC002  Login User with correct email and password
 * TC003  Login User with incorrect email and password
 * TC004  Logout User
 *
 * Each test creates its own user. The account is deleted automatically after the test.
 */
import { test, expect } from "../../fixtures/pomFixture";
import { URLS } from "../../config/urls";

test.describe("User Login", { tag: "@login" }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });


  test("@regression TC002 - Login User with correct email and password", async ({ page, homePage, accountFlow, registerUser }) => {
    await test.step("Register a fresh user, then logout", async () => {
      await accountFlow.register(registerUser);
      await homePage.logout();
      await expect(page).toHaveURL(URLS.LOGIN);
    });

    await test.step("Login with valid credentials", async () => {
      await accountFlow.login(registerUser);
    });

    await test.step("Delete the account", async () => {
      await accountFlow.deleteAccount();
    });
  });


  test("@regression TC003 - Login User with incorrect email and password", async ({ page, homePage, loginPage }) => {
    await homePage.openLoginPage();
    await expect(page).toHaveURL(URLS.LOGIN);
    await expect(loginPage.loginToYourAccountHeading).toBeVisible();

    await loginPage.login("invalid@test.com", "WrongPassword123");

    await expect(loginPage.loginErrorMessage).toHaveText("Your email or password is incorrect!");
    /* A failed login must not navigate away from /login. */
    await expect(page).toHaveURL(URLS.LOGIN);
  });


  test("@regression TC004 - Logout User", async ({ page, homePage, loginPage, accountFlow, registerUser }) => {
    await test.step("Register a fresh user", async () => {
      await accountFlow.register(registerUser);
    });

    await test.step("Logout and verify we land on the login screen", async () => {
      await homePage.logout();
      await expect(page).toHaveURL(URLS.LOGIN);
      await expect(loginPage.loginToYourAccountHeading).toBeVisible();
    });
  });
});
