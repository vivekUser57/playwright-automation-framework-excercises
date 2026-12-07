import registerData from "../test-data/registerData.json";
import { RegisterUser } from "../types/RegisterUser";

/**
 * Builds RegisterUser payloads.
 *
 * Static defaults come from `test-data/registerData.json`; the email is
 * regenerated on every call so parallel or repeated runs never hit
 * "Email Address already exist!".
 */
export class RegisterUserFactory {
  /**
   * Creates a user with a unique email. Any field can be pinned via `overrides`.
   *
   * @param overrides - Fields to replace in the generated payload.
   */
  static create(overrides: Partial<RegisterUser> = {}): RegisterUser {
    const uniqueEmail = `qa.${Date.now()}.${Math.floor(Math.random() * 1_000_000)}@test.com`;

    return {
      /*
       * registerData.json has no offers / company / address2 —
       * supply safe defaults so the RegisterUser contract is always met.
       */
      offers: false,
      company: "",
      address2: "",
      ...(registerData as Partial<RegisterUser>),
      email: uniqueEmail,
      ...overrides,
    } as RegisterUser;
  }
}
