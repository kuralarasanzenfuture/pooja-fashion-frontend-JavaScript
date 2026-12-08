import discountService from "../services/discountService.js";

/**
 * Discount API layer re-exporting service methods.
 */
export const discountApi = { ...discountService };

export default discountApi;
