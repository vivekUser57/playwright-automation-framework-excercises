/**
 * Registration data for a new site account.
 * Built by `RegisterUserFactory`.
 */
export interface RegisterUser {
  /** Signup mini-form */
  name: string;
  email: string;

  /** Account Information section */
  title: string;
  password: string;
  day: string;
  month: string;
  year: string;
  newsletter: boolean;
  offers: boolean;

  /** Address Information section */
  firstName: string;
  lastName: string;
  company: string;
  address: string;
  address2: string;
  country: string;
  state: string;
  city: string;
  zipcode: string;
  mobile: string;
}