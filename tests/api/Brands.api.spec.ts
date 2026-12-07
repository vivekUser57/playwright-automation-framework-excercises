/**
 * Brands API tests
 *
 * API3  Get All Brands List
 * API4  PUT To All Brands List
 *
 * Each test: script assertions first, then baseline path validation + value assertion
 * (api/baselines/*.json).
 */
import { test, expect } from "../../fixtures/pomFixture";

test.describe("Brands API", { tag: "@api" }, () => {


  test("@regression API3 - Get All Brands List", async ({ brandsApi }) => {
    const body = await brandsApi.getAllBrands();

    expect(body).toHaveResponseCode(200);
    expect(body.brands.length, "Brands list should not be empty").toBeGreaterThan(0);

    expect(body).toMatchBaseline("brandsList");
  });


  test("@regression API4 - PUT To All Brands List", async ({ brandsApi }) => {
    const body = await brandsApi.putToAllBrands();

    expect(body).toHaveApiMessage(405, "This request method is not supported.");

    expect(body).toMatchBaseline("messageResponse");
  });
});
