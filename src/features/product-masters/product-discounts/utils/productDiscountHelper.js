import {
  DISCOUNT_TYPES,
  CAMPAIGN_STATUSES,
  formatCurrency,
  formatDiscountValue,
  computeCampaignStatusClient,
  getCampaignStatusMeta,
  formatDateTimeDisplay,
  toLocalDateTimeInput,
  fromLocalDateTimeInput,
  getDiscountErrorMessage,
} from "../../discounts/utils/discountHelper.js";

export {
  DISCOUNT_TYPES,
  CAMPAIGN_STATUSES,
  formatCurrency,
  formatDiscountValue,
  computeCampaignStatusClient,
  getCampaignStatusMeta,
  formatDateTimeDisplay,
  toLocalDateTimeInput,
  fromLocalDateTimeInput,
  getDiscountErrorMessage,
};

export const getMappingCampaignStatus = (mapping = {}) => {
  return computeCampaignStatusClient({
    is_active: mapping.discount_is_active !== undefined ? mapping.discount_is_active : true,
    start_at: mapping.discount_start_at,
    end_at: mapping.discount_end_at,
  });
};

export const getMappingScopeMeta = (mapping = {}) => {
  const isVariant = Boolean(mapping?.variant_id);
  if (isVariant) {
    return {
      isVariant: true,
      label: "Variant Override",
      shortLabel: "Variant",
      badgeClass:
        "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    };
  }
  return {
    isVariant: false,
    label: "Product-Wide",
    shortLabel: "Product",
    badgeClass:
      "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25",
  };
};

