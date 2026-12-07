import { faker } from "@faker-js/faker";
import { ContactUsDetails } from "../types/ContactUsDetails";

/**
 * Builds random Contact Us form data.
 */
export class ContactUsFactory {
  /**
   * Creates a contact form payload. Any field can be pinned via `overrides`.
   *
   * @param overrides - Fields to replace in the generated payload.
   */
  static create(overrides: Partial<ContactUsDetails> = {}): ContactUsDetails {
    return {
      name: faker.person.fullName(),
      email: faker.internet.email(),
      subject: faker.lorem.words(4),
      message: faker.lorem.paragraphs(2),
      ...overrides,
    };
  }
}
