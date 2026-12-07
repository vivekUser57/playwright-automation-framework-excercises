/**
 * Account API tests
 *
 * API7   POST To Verify Login with valid details
 * API8   POST To Verify Login without email parameter
 * API9   DELETE To Verify Login
 * API10  POST To Verify Login with invalid details
 * API11  POST To Create/Register User Account
 * API12  DELETE METHOD To Delete User Account
 * API13  PUT METHOD To Update User Account
 * API14  GET user account detail by email
 *
 * `apiUser` is created through the API before the test; every account
 * created in a test is deleted automatically afterwards.
 * Each call: script assertions first, then baseline path validation + value assertion.
 */
import { test, expect } from "../../fixtures/pomFixture";

test.describe("Account API", { tag: "@api" }, () => {


  test("@regression API7 - POST To Verify Login with valid details", async ({ accountApi, apiUser }) => {
    const body = await accountApi.verifyLogin(apiUser.email, apiUser.password);

    expect(body).toHaveApiMessage(200, "User exists!");

    expect(body).toMatchBaseline("messageResponse");
  });


  test("@regression API8 - POST To Verify Login without email parameter", async ({ accountApi }) => {
    const body = await accountApi.verifyLoginWithoutEmail("AnyPassword123");

    expect(body).toHaveApiMessage(400, "Bad request, email or password parameter is missing in POST request.");

    expect(body).toMatchBaseline("messageResponse");
  });


  test("@regression API9 - DELETE To Verify Login", async ({ accountApi }) => {
    const body = await accountApi.deleteVerifyLogin();

    expect(body).toHaveApiMessage(405, "This request method is not supported.");

    expect(body).toMatchBaseline("messageResponse");
  });


  test("@regression API10 - POST To Verify Login with invalid details", async ({ accountApi, registerUser }) => {
    /* registerUser was never created, so its credentials are invalid. */
    const body = await accountApi.verifyLogin(registerUser.email, "WrongPassword123");

    expect(body).toHaveApiMessage(404, "User not found!");

    expect(body).toMatchBaseline("messageResponse");
  });


  test("@regression API11 - POST To Create/Register User Account", async ({ accountApi, registerUser }) => {
    await test.step("Create the account", async () => {
      const body = await accountApi.createAccount(registerUser);
      expect(body).toHaveApiMessage(201, "User created!");
      expect(body).toMatchBaseline("messageResponse");
    });

    await test.step("The new account is stored with the submitted details", async () => {
      const body = await accountApi.getUserDetailByEmail(registerUser.email);
      expect(body).toHaveResponseCode(200);
      expect(body).toMatchBaseline("userDetail", registerUser);
    });
  });


  test("@regression API12 - DELETE METHOD To Delete User Account", async ({ accountApi, apiUser }) => {
    await test.step("Delete the account", async () => {
      const body = await accountApi.deleteAccount(apiUser.email, apiUser.password);
      expect(body).toHaveApiMessage(200, "Account deleted!");
      expect(body).toMatchBaseline("messageResponse");
    });

    await test.step("The deleted account can no longer log in", async () => {
      const body = await accountApi.verifyLogin(apiUser.email, apiUser.password);
      expect(body).toHaveApiMessage(404, "User not found!");
    });
  });


  test("@regression API13 - PUT METHOD To Update User Account", async ({ accountApi, apiUser }) => {
    const updatedUser = { ...apiUser, firstName: "Updated", city: "Mumbai", company: "Updated Co" };

    await test.step("Update the account", async () => {
      const body = await accountApi.updateAccount(updatedUser);
      expect(body).toHaveApiMessage(200, "User updated!");
      expect(body).toMatchBaseline("messageResponse");
    });

    await test.step("The changes are saved", async () => {
      const body = await accountApi.getUserDetailByEmail(apiUser.email);
      expect(body).toHaveValues({
        "$.responseCode": 200,
        "$.user.first_name": updatedUser.firstName,
        "$.user.city": updatedUser.city,
        "$.user.company": updatedUser.company,
      });
      expect(body).toMatchBaseline("userDetail", updatedUser);
    });
  });


  test("@regression API14 - GET user account detail by email", async ({ accountApi, apiUser }) => {
    const body = await accountApi.getUserDetailByEmail(apiUser.email);

    expect(body).toHaveValues({
      "$.responseCode": 200,
      "$.user.email": apiUser.email,
      "$.user.name": apiUser.name,
    });

    expect(body).toMatchBaseline("userDetail", apiUser);
  });
});
