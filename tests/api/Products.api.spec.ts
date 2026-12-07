/**
 * Products API tests
 *
 * API1  Get All Products List
 * API2  POST To All Products List
 * API5  POST To Search Product (top, tshirt, jean)
 * API6  POST To Search Product without search_product parameter
 *
 * Each test: script assertions first, then baseline path validation + value assertion
 * (api/baselines/*.json).
 */
import { test, expect } from "../../fixtures/pomFixture";

const SEARCH_TERMS = ["top", "tshirt", "jean"];

test.describe("Products API", { tag: "@api" }, () => {


  test("@regression API1 - Get All Products List", async ({ productsApi }) => {
    const body = await productsApi.getAllProducts();

    expect(body).toHaveResponseCode(200);
    expect(body.products.length, "Products list should not be empty").toBeGreaterThan(0);

    expect(body).toMatchBaseline("productsList");
  });


  test("@regression API2 - POST To All Products List", async ({ productsApi }) => {
    const body = await productsApi.postToAllProducts();

    expect(body).toHaveApiMessage(405, "This request method is not supported.");

    expect(body).toMatchBaseline("messageResponse");
  });


  for (const term of SEARCH_TERMS) {
    test(`@regression API5 - POST To Search Product: "${term}"`, async ({ productsApi }) => {
      const body = await productsApi.searchProduct(term);

      expect(body).toHaveResponseCode(200);
      expect(body.products).toAllMatchSearchTerm(term);

      expect(body).toMatchBaseline("searchProduct");
    });
  }


  test("@regression API6 - POST To Search Product without search_product parameter", async ({ productsApi }) => {
    const body = await productsApi.searchProductWithoutParameter();

    expect(body).toHaveApiMessage(400, "Bad request, search_product parameter is missing in POST request.");

    expect(body).toMatchBaseline("messageResponse");
  });
});
