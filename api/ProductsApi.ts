import { BaseApi } from "./BaseApi";
import { API_ENDPOINTS } from "../config/urls";
import {
  MessageResponse,
  ProductsListResponse,
} from "./responses";

/**
 * Products endpoints: API 1, 2, 5, 6.
 */
export class ProductsApi extends BaseApi {
  /**
   * API 1 — GET /api/productsList: all products.
   */
  async getAllProducts(): Promise<ProductsListResponse> {
    return this.send<ProductsListResponse>("GET", API_ENDPOINTS.PRODUCTS_LIST);
  }

  /**
   * API 2 — POST /api/productsList: not supported (405).
   */
  async postToAllProducts(): Promise<MessageResponse> {
    return this.send<MessageResponse>("POST", API_ENDPOINTS.PRODUCTS_LIST);
  }

  /**
   * API 5 — POST /api/searchProduct: products matching the search term.
   *
   * @param searchTerm - e.g. "top", "tshirt", "jean".
   */
  async searchProduct(searchTerm: string): Promise<ProductsListResponse> {
    return this.send<ProductsListResponse>("POST", API_ENDPOINTS.SEARCH_PRODUCT, {
      form: { search_product: searchTerm },
    });
  }

  /**
   * API 6 — POST /api/searchProduct without `search_product`: bad request (400).
   */
  async searchProductWithoutParameter(): Promise<MessageResponse> {
    return this.send<MessageResponse>("POST", API_ENDPOINTS.SEARCH_PRODUCT);
  }
}
