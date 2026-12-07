import { faker } from "@faker-js/faker";
import { PaymentDetails } from "../types/PaymentDetails";

/**
 * Builds card data for the payment page.
 */
export class PaymentFactory {
  /**
   * Creates payment details with a Luhn-valid dummy Visa number
   * and a random CVC. Any field can be pinned via `overrides`.
   *
   * @param overrides - Fields to replace in the generated payload.
   */
  static create(overrides: Partial<PaymentDetails> = {}): PaymentDetails {
    return {
      nameOnCard: faker.person.fullName(),
      cardNumber: "4111111111111111",
      cvc: String(faker.number.int({ min: 100, max: 999 })),
      expiryMonth: "12",
      expiryYear: "2028",
      ...overrides,
    };
  }
}
