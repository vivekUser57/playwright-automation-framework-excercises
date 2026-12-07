/**
 * Site root. Shared by `playwright.config.ts` (baseURL) and `URLS`.
 */
export const BASE_URL = "https://automationexercise.com";

/**
 * Central URL registry. Specs and POMs read from here,
 * so there are no magic URL strings scattered across the codebase.
 */
export const URLS = {
  HOME: `${BASE_URL}/`,
  LOGIN: `${BASE_URL}/login`,
  PRODUCTS: `${BASE_URL}/products`,
  PRODUCT_DETAILS: `${BASE_URL}/product_details`,
  CONTACT_US: `${BASE_URL}/contact_us`,
  TEST_CASES: `${BASE_URL}/test_cases`,
  VIEW_CART: `${BASE_URL}/view_cart`,
  CHECKOUT: `${BASE_URL}/checkout`,
  PAYMENT: `${BASE_URL}/payment`,
  PAYMENT_DONE: `${BASE_URL}/payment_done`,
} as const;

/**
 * API endpoints — https://automationexercise.com/api_list
 * Paths are relative to BASE_URL (Playwright's baseURL).
 */
export const API_ENDPOINTS = {
  PRODUCTS_LIST: "/api/productsList",
  BRANDS_LIST: "/api/brandsList",
  SEARCH_PRODUCT: "/api/searchProduct",
  VERIFY_LOGIN: "/api/verifyLogin",
  CREATE_ACCOUNT: "/api/createAccount",
  DELETE_ACCOUNT: "/api/deleteAccount",
  UPDATE_ACCOUNT: "/api/updateAccount",
  GET_USER_DETAIL_BY_EMAIL: "/api/getUserDetailByEmail",
} as const;
