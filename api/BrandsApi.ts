import { BaseApi } from "./BaseApi";
import { API_ENDPOINTS } from "../config/urls";
import {
  BrandsListResponse,
  MessageResponse,
} from "./responses";

/**
 * Brands endpoints: API 3, 4.
 */
export class BrandsApi extends BaseApi {
  /**
   * API 3 — GET /api/brandsList: all brands.
   */
  async getAllBrands(): Promise<BrandsListResponse> {
    return this.send<BrandsListResponse>("GET", API_ENDPOINTS.BRANDS_LIST);
  }

  /**
   * API 4 — PUT /api/brandsList: not supported (405).
   */
  async putToAllBrands(): Promise<MessageResponse> {
    return this.send<MessageResponse>("PUT", API_ENDPOINTS.BRANDS_LIST);
  }
}
