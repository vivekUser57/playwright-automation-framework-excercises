/**
 * Product and cart tests
 *
 * TC008  Verify All Products and product detail page
 * TC009  Search Product
 * TC012  Add Products in Cart
 * TC013  Verify Product quantity in Cart
 * TC017  Remove Products From Cart
 * TC018  View Category Products
 * TC019  View & Cart Brand Products
 * TC020  Search Products and Verify Cart After Login
 * TC021  Add review on product
 * TC022  Add to cart from Recommended items
 *
 * TC014 is in Checkout.spec.ts.
 */
import { faker } from "@faker-js/faker";
import { test, expect } from "../../fixtures/pomFixture";
import { URLS } from "../../config/urls";

test.describe("Products & Cart", { tag: "@product" }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });


  test("@regression TC008 - Verify All Products and product detail page", async ({ page, productPage }) => {
    await productPage.openProducts();
    await expect(page).toHaveURL(URLS.PRODUCTS);
    await expect(productPage.allProductsHeading).toBeVisible();
    await expect(productPage.viewProductLinks.first()).toBeVisible();

    await productPage.openProduct(2);
    await expect(page).toHaveURL(/.*\/product_details/);

    /* Name, category, price (Rs. <number>), availability, condition and brand are all filled in. */
    await expect(productPage).toShowCompleteProductDetails();
  });


  test("@regression TC009 - Search Product", async ({ page, productPage }) => {
    const searchText = "Top";

    await productPage.openProducts();
    await expect(page).toHaveURL(URLS.PRODUCTS);
    await expect(productPage.allProductsHeading).toBeVisible();

    await productPage.searchProduct(searchText);
    await expect(productPage.searchedProductsHeading).toHaveText(
      "Searched Products",
    );

    const results = await productPage.getSearchedProducts();
    expect(results.length, "Search should return at least one product").toBeGreaterThan(0);

    await productPage.verifyAverageSearchResult(searchText);
  });


  test("@regression TC012 - Add Products in Cart", async ({ page, productPage, cartPage }) => {
    await productPage.openProducts();
    await expect(page).toHaveURL(URLS.PRODUCTS);
    await expect(productPage.allProductsHeading).toBeVisible();

    /* Capture name/price from the listing BEFORE adding — avoids hardcoded strings. */
    const info1 = await productPage.getProductCardInfo(1);
    const info2 = await productPage.getProductCardInfo(2);
    expect(info1.name, "Product 1 name should be readable").toBeTruthy();
    expect(info2.name, "Product 2 name should be readable").toBeTruthy();
    const { name: p1Name, price: p1Price } = info1 as { name: string; price: string };
    const { name: p2Name, price: p2Price } = info2 as { name: string; price: string };

    await productPage.addProductToCart(1);
    await productPage.clickContinueShopping();
    await productPage.addProductToCart(2);

    await cartPage.openCart();
    await expect(page).toHaveURL(URLS.VIEW_CART);
    await expect(cartPage.cartRows).toHaveCount(2);

    /* With quantity = 1 the line total equals the unit price. */
    await expect.soft(cartPage).toHaveCartProduct({ name: p1Name, price: p1Price, quantity: "1", total: p1Price });
    await expect.soft(cartPage).toHaveCartProduct({ name: p2Name, price: p2Price, quantity: "1", total: p2Price });
  });


  test("@regression TC013 - Verify Product quantity in Cart", async ({ page, productPage, cartPage }) => {
    const desiredQuantity = 4;

    await productPage.openProduct(1);
    await expect(page).toHaveURL(/.*product_details/);

    const { name: detailName } = await productPage.getProductDetails();
    expect(detailName, "Detail-page product name should be readable").toBeTruthy();

    await productPage.setQuantity(desiredQuantity);
    await productPage.addCurrentProductToCart();
    await productPage.openViewCart();
    await expect(page).toHaveURL(URLS.VIEW_CART);

    await expect(cartPage).toHaveCartProduct({ name: detailName as string, quantity: String(desiredQuantity) });
  });


  test("@regression TC017 - Remove Products From Cart", async ({ page, productPage, cartPage, orderFlow }) => {
    /* Capture the name upfront so we can remove the correct cart row. */
    await productPage.openProducts();
    await expect(page).toHaveURL(URLS.PRODUCTS);
    const info = await productPage.getProductCardInfo(1);
    expect(info.name, "Product 1 name should be readable").toBeTruthy();

    await orderFlow.addProductAndOpenCart(1);
    await expect(cartPage.cartRows).toHaveCount(1);

    await cartPage.removeProduct(info.name as string);
    await expect(cartPage.emptyCartMessage).toBeVisible();
  });


  test("@regression TC018 - View Category Products", async ({ page, productPage }) => {
    await productPage.openProducts();
    await expect(productPage.categoriesHeading).toBeVisible();

    await productPage.openSubcategory("Women", "Dress");
    await expect(page).toHaveURL(/\/category_products\/\d+/);
    await expect(productPage.categoryPageHeading).toContainText(/WOMEN\s*-\s*DRESS/i);

    await productPage.openSubcategory("Men", "Tshirts");
    await expect(page).toHaveURL(/\/category_products\/\d+/);
    await expect(productPage.categoryPageHeading).toContainText(/MEN\s*-\s*TSHIRTS/i);
  });


  test("@regression TC019 - View & Cart Brand Products", async ({ page, productPage }) => {
    await productPage.openProducts();
    await expect(productPage.brandsHeading).toBeVisible();

    await productPage.openBrand("Polo");
    await expect(page).toHaveURL(/\/brand_products\/Polo/);
    await expect(productPage.categoryPageHeading).toContainText(/POLO/i);

    await productPage.openBrand("Madame");
    await expect(page).toHaveURL(/\/brand_products\/Madame/);
    await expect(productPage.categoryPageHeading).toContainText(/MADAME/i);
  });


  test("@regression TC020 - Search Products and Verify Cart After Login", async ({ page, homePage, productPage, cartPage, accountFlow, registerUser }) => {
    let addedNames: string[] = [];

    await test.step("Register a fresh user (for the login step later)", async () => {
      await accountFlow.register(registerUser);
    });

    await test.step("Search and add every result to the cart", async () => {
      await productPage.openProducts();
      await productPage.searchProduct("Top");
      await expect(productPage.searchedProductsHeading).toBeVisible();
      addedNames = await productPage.addAllSearchedProductsToCart();
      expect(addedNames.length, "Should have added at least one product").toBeGreaterThan(0);

      await cartPage.openCart();
      await expect(page).toHaveURL(URLS.VIEW_CART);
      await expect(cartPage.cartRows).toHaveCount(addedNames.length);
    });

    await test.step("Logout, log back in and verify the cart kept the items", async () => {
      await homePage.logout();
      await accountFlow.login(registerUser);

      await cartPage.openCart();
      await expect(page).toHaveURL(URLS.VIEW_CART);
      for (const name of addedNames) {
        await expect(cartPage.getRowByProductName(name)).toBeVisible();
      }
    });
  });


  test("@regression TC021 - Add review on product", async ({ page, productPage }) => {
    await productPage.openProducts();
    await expect(page).toHaveURL(URLS.PRODUCTS);

    await productPage.openProduct(1);
    await expect(page).toHaveURL(/.*product_details/);
    await expect(productPage.writeYourReviewHeading).toBeVisible();

    await productPage.submitReview({
      name: faker.person.fullName(),
      email: faker.internet.email(),
      review: faker.lorem.sentences(2),
    });

    await expect(productPage.reviewSuccessMessage).toBeVisible();
  });


  test("@regression TC022 - Add to cart from Recommended items", async ({ page, homePage, productPage, cartPage }) => {
    /* Home page is already loaded by beforeEach. */
    await homePage.scrollToBottom();
    await expect(homePage.recommendedItemsHeading).toBeVisible();

    const recommendedName = await homePage.getRecommendedItemName(1);
    expect(recommendedName, "Recommended item name should be readable").toBeTruthy();

    await homePage.addRecommendedItemToCart(1);
    await productPage.clickContinueShopping();

    await cartPage.openCart();
    await expect(page).toHaveURL(URLS.VIEW_CART);
    await expect(cartPage.getRowByProductName(recommendedName)).toBeVisible();
  });
});
