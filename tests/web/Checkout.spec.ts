/**
 * Checkout tests
 *
 * TC014  Place Order: Register while Checkout
 * TC015  Place Order: Register before Checkout
 * TC016  Place Order: Login before Checkout
 * TC023  Verify address details in checkout page
 * TC024  Download Invoice after purchase order
 *
 * Each test creates its own user. The account is deleted automatically after the test.
 */
import { test, expect } from "../../fixtures/pomFixture";
import { URLS } from "../../config/urls";

test.describe("Checkout", { tag: "@checkout" }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });


  test("@regression TC014 - Place Order: Register while Checkout", async ({ page, cartPage, checkoutPage, accountFlow, orderFlow, registerUser }) => {
    await test.step("Add a product to the cart as a guest", async () => {
      await orderFlow.addProductAndOpenCart(1);
      await expect(cartPage.cartRows).toHaveCount(1);
    });

    await test.step("Proceed to checkout and choose Register / Login", async () => {
      await cartPage.proceedToCheckout();
      await cartPage.clickRegisterLogin();
      await expect(page).toHaveURL(URLS.LOGIN);
    });

    await test.step("Register from the login page", async () => {
      await accountFlow.registerFromLoginPage(registerUser);
    });

    await test.step("Return to the cart and proceed to checkout", async () => {
      await cartPage.openCart();
      await cartPage.proceedToCheckout();
      await expect(page).toHaveURL(URLS.CHECKOUT);
      await checkoutPage.verifyAddressAndOrderVisible();
    });

    await test.step("Place the order and pay", async () => {
      await orderFlow.placeOrderAndPay(registerUser.name);
    });
  });


  test("@regression TC015 - Place Order: Register before Checkout", async ({ checkoutPage, accountFlow, orderFlow, registerUser }) => {
    await test.step("Register a new user", async () => {
      await accountFlow.register(registerUser);
    });

    await test.step("Add a product and proceed to checkout", async () => {
      await orderFlow.addProductAndCheckout(1);
      await checkoutPage.verifyAddressAndOrderVisible();
    });

    await test.step("Place the order and pay", async () => {
      await orderFlow.placeOrderAndPay(registerUser.name);
    });
  });


  test("@regression TC016 - Place Order: Login before Checkout", async ({ homePage, accountFlow, orderFlow, registerUser }) => {
    /*
     * The site rejects duplicate emails, so we register once to obtain
     * valid credentials, then logout and log back in.
     */
    await test.step("Prepare: register, then logout", async () => {
      await accountFlow.register(registerUser);
      await homePage.logout();
    });

    await test.step("Login with existing credentials", async () => {
      await accountFlow.login(registerUser);
    });

    await test.step("Add a product, checkout and pay", async () => {
      await orderFlow.addProductAndCheckout(1);
      await orderFlow.placeOrderAndPay(registerUser.name);
    });
  });


  test("@regression TC023 - Verify address details in checkout page", async ({ checkoutPage, accountFlow, orderFlow, registerUser }) => {
    await test.step("Register a user with known address data", async () => {
      await accountFlow.register(registerUser);
    });

    await test.step("Add a product and reach the checkout page", async () => {
      await orderFlow.addProductAndCheckout(1);
    });

    await test.step("Delivery and billing blocks contain the registered address", async () => {
      await expect(checkoutPage).toShowAddressOf(registerUser);
    });
  });


  test("@regression TC024 - Download Invoice after purchase order", async ({ paymentPage, accountFlow, orderFlow, registerUser }) => {
    await test.step("Register, add a product, checkout and pay", async () => {
      await accountFlow.register(registerUser);
      await orderFlow.addProductAndCheckout(1);
      await orderFlow.placeOrderAndPay(registerUser.name);
    });

    await test.step("Download the invoice and verify a file was produced", async () => {
      await expect(paymentPage.downloadInvoiceButton).toBeVisible();
      const download = await paymentPage.downloadInvoice();
      const fileName = download.suggestedFilename();
      expect(fileName, "Suggested filename should not be empty").toBeTruthy();
      await download.saveAs(`test-results/${fileName}`);
    });
  });
});
