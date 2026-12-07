import { BaseApi } from "./BaseApi";
import { API_ENDPOINTS } from "../config/urls";
import { RegisterUser } from "../types/RegisterUser";
import {
  MessageResponse,
  UserDetailResponse,
} from "./responses";

/**
 * Account endpoints: API 7 – 14.
 *
 * Remembers every account it creates, so the `accountApi` fixture
 * can delete them after the test — even when the test fails.
 */
export class AccountApi extends BaseApi {
  private readonly createdUsers = new Map<string, RegisterUser>();

  /**
   * API 7 / 10 — POST /api/verifyLogin.
   * Valid details → 200 "User exists!"; invalid → 404 "User not found!".
   *
   * @param email - Account email.
   * @param password - Account password.
   */
  async verifyLogin(email: string, password: string): Promise<MessageResponse> {
    return this.send<MessageResponse>("POST", API_ENDPOINTS.VERIFY_LOGIN, {
      form: { email, password },
    });
  }

  /**
   * API 8 — POST /api/verifyLogin without `email`: bad request (400).
   *
   * @param password - Any password.
   */
  async verifyLoginWithoutEmail(password: string): Promise<MessageResponse> {
    return this.send<MessageResponse>("POST", API_ENDPOINTS.VERIFY_LOGIN, {
      form: { password },
    });
  }

  /**
   * API 9 — DELETE /api/verifyLogin: not supported (405).
   */
  async deleteVerifyLogin(): Promise<MessageResponse> {
    return this.send<MessageResponse>("DELETE", API_ENDPOINTS.VERIFY_LOGIN);
  }

  /**
   * API 11 — POST /api/createAccount: 201 "User created!".
   *
   * @param user - Account data, usually from `RegisterUserFactory`.
   */
  async createAccount(user: RegisterUser): Promise<MessageResponse> {
    const body = await this.send<MessageResponse>("POST", API_ENDPOINTS.CREATE_ACCOUNT, {
      form: this.toAccountForm(user),
    });
    if (body.responseCode === 201) this.createdUsers.set(user.email, user);
    return body;
  }

  /**
   * API 12 — DELETE /api/deleteAccount: 200 "Account deleted!".
   *
   * @param email - Account email.
   * @param password - Account password.
   */
  async deleteAccount(email: string, password: string): Promise<MessageResponse> {
    const body = await this.send<MessageResponse>("DELETE", API_ENDPOINTS.DELETE_ACCOUNT, {
      form: { email, password },
    });
    if (body.responseCode === 200) this.createdUsers.delete(email);
    return body;
  }

  /**
   * API 13 — PUT /api/updateAccount: 200 "User updated!".
   * The account is identified by `user.email` + `user.password`.
   *
   * @param user - Full account data with the changed fields.
   */
  async updateAccount(user: RegisterUser): Promise<MessageResponse> {
    return this.send<MessageResponse>("PUT", API_ENDPOINTS.UPDATE_ACCOUNT, {
      form: this.toAccountForm(user),
    });
  }

  /**
   * API 14 — GET /api/getUserDetailByEmail: account details.
   *
   * @param email - Account email.
   */
  async getUserDetailByEmail(email: string): Promise<UserDetailResponse> {
    return this.send<UserDetailResponse>("GET", API_ENDPOINTS.GET_USER_DETAIL_BY_EMAIL, {
      params: { email },
    });
  }

  /**
   * Deletes every account created through this client that still exists.
   * Best-effort: a failure is logged, not thrown.
   */
  async cleanup(): Promise<void> {
    for (const user of [...this.createdUsers.values()]) {
      try {
        await this.deleteAccount(user.email, user.password);
      } catch (error) {
        console.warn(`Cleanup: could not delete account ${user.email}`, error);
      }
    }
  }

  /**
   * Maps a RegisterUser to the form fields expected by
   * createAccount / updateAccount.
   */
  private toAccountForm(user: RegisterUser): Record<string, string> {
    return {
      name: user.name,
      email: user.email,
      password: user.password,
      title: user.title,
      birth_date: user.day,
      birth_month: user.month,
      birth_year: user.year,
      firstname: user.firstName,
      lastname: user.lastName,
      company: user.company,
      address1: user.address,
      address2: user.address2,
      country: user.country,
      zipcode: user.zipcode,
      state: user.state,
      city: user.city,
      mobile_number: user.mobile,
    };
  }
}
