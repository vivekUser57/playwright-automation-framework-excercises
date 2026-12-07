/**
 * Registration tests
 *
 * TC001  Register User
 * TC005  Register User with existing email
 *
 * Each test creates its own user. The account is deleted automatically after the test.
 */
import { test, expect } from "../../fixtures/pomFixture";
import { URLS } from "../../config/urls";

test.describe("User Registration", { tag: "@register" }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });


  test("@regression TC001 - Register User", async ({ accountFlow, registerUser }) => {
    await test.step("Register a new user and verify 'Logged in as'", async () => {
      await accountFlow.register(registerUser);
    });

    await test.step("Delete the account and verify 'Account Deleted!'", async () => {
      await accountFlow.deleteAccount();
    });
  });


  test("@regression TC005 - Register User with existing email", async ({ page, homePage, loginPage, accountFlow, registerUser }) => {
    await test.step("Register a fresh user, then logout", async () => {
      await accountFlow.register(registerUser);
      await homePage.logout();
      await expect(page).toHaveURL(URLS.LOGIN);
    });

    await test.step("Retry signup with the same email — expect duplicate error", async () => {
      await loginPage.startSignup(registerUser.name, registerUser.email);
      await expect(loginPage.emailAlreadyExistsMessage).toHaveText(/email address already exist/i);
    });
  });
});
