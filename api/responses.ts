/**
 * TypeScript shapes of the API responses — compile-time only (autocomplete,
 * type checks). The runtime source of truth for structure and values is
 * the baseline in api/baselines/*.json.
 */

/**
 * Body of every endpoint that answers with a plain message,
 * e.g. { "responseCode": 405, "message": "This request method is not supported." }
 */
export interface MessageResponse {
  responseCode: number;
  message: string;
}

export interface Product {
  id: number;
  name: string;
  price: string;
  brand: string;
  category: {
    usertype: { usertype: string };
    category: string;
  };
}

export interface ProductsListResponse {
  responseCode: number;
  products: Product[];
}

export interface Brand {
  id: number;
  brand: string;
}

export interface BrandsListResponse {
  responseCode: number;
  brands: Brand[];
}

export interface UserDetail {
  id: number;
  name: string;
  email: string;
  title: string;
  birth_day: string;
  birth_month: string;
  birth_year: string;
  first_name: string;
  last_name: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  state: string;
  city: string;
  zipcode: string;
}

export interface UserDetailResponse {
  responseCode: number;
  user: UserDetail;
}
