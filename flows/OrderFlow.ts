import { expect, Page } from "@playwright/test";
import { faker } from "@faker-js/faker";
import { ProductPage } from "../pages/ProductPage";
import { CartPage } from "../pages/CartPage";
import { CheckoutPage } from "../pages/CheckoutPage";
import { PaymentPage } from "../pages/PaymentPage";
import { PaymentFactory } from "../data-factory/paymentFactory";
import { URLS } from "../config/urls";

/**
 * Multi-page shopping journeys: product → cart → checkout → payment.
 */
export class OrderFlow {
  constructor(
    private readonly page: Page,
    private readonly productPage: ProductPage,
    private readonly cartPage: CartPage,
    private readonly checkoutPage: CheckoutPage,
    private readonly paymentPage: PaymentPage,
  ) {}

  /**
   * Adds a product from the listing and opens the cart.
   *
   * @param position - 1-based position on the listing page.
   */
  async addProductAndOpenCart(position = 1): Promise<void> {
    await this.productPage.openProducts();
    await expect(this.productPage.allProductsHeading).toBeVisible();
    await this.productPage.addProductToCart(position);
    await this.productPage.clickContinueShopping();
    await this.cartPage.openCart();
    await expect(this.page).toHaveURL(URLS.VIEW_CART);
  }

  /**
   * Adds a product and proceeds to checkout. Requires a logged-in user.
   *
   * @param position - 1-based position on the listing page.
   */
  async addProductAndCheckout(position = 1): Promise<void> {
    await this.addProductAndOpenCart(position);
    await this.cartPage.proceedToCheckout();
    await expect(this.page).toHaveURL(URLS.CHECKOUT);
  }

  /**
   * From the checkout page: adds a comment, places the order, pays
   * and asserts the order confirmation.
   *
   * @param nameOnCard - Card holder name.
   */
  async placeOrderAndPay(nameOnCard: string): Promise<void> {
    await this.checkoutPage.enterComment(faker.lorem.sentence());
    await this.checkoutPage.placeOrder();
    await expect(this.page).toHaveURL(URLS.PAYMENT);
    await this.paymentPage.fillPaymentDetails(PaymentFactory.create({ nameOnCard }));
    await this.paymentPage.payAndConfirmOrder();
    await expect(this.paymentPage.orderSuccessMessage).toBeVisible();
  }
}
