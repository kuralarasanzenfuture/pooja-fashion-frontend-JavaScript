/**
 * Discount Master Helpers, Formatting & Retail Promotional Constants
 * Matches backend C:\Users\zenfu\Desktop\pb\pooja-fashion-backend-javascript\src\modules\product-master\discounts
 */

export const DISCOUNT_TYPES = Object.freeze({
  PERCENTAGE: "PERCENTAGE",
  FIXED_AMOUNT: "FIXED_AMOUNT",
});

export const CAMPAIGN_STATUSES = Object.freeze({
  ACTIVE: "ACTIVE",
  UPCOMING: "UPCOMING",
  EXPIRED: "EXPIRED",
  INACTIVE: "INACTIVE",
});

export const DISCOUNT_TYPE_OPTIONS = [
  {
    value: DISCOUNT_TYPES.PERCENTAGE,
    label: "Percentage (%)",
    shortLabel: "% Off",
    description: "Deducts a percentage off the selling total (up to 100%)",
  },
  {
    value: DISCOUNT_TYPES.FIXED_AMOUNT,
    label: "Fixed Flat (₹)",
    shortLabel: "₹ Flat",
    description: "Deducts a fixed Rupee amount from the subtotal",
  },
];

/**
 * Demo promotional discount seed templates configured in frontend Seed Defaults modal
 */
export const STANDARD_DISCOUNT_TEMPLATES = [
  {
    id: 1,
    discount_code: "SUMMER10",
    discount_name: "Summer Sale 10%",
    discount_type: DISCOUNT_TYPES.PERCENTAGE,
    discount_value: 10,
    minimum_quantity: null,
    maximum_discount: 500,
    priority: 1,
    is_stackable: false,
    is_active: true,
    usage: "Seasonal summer 10% offer across apparel collections (cap ₹500)",
  },
  {
    id: 2,
    discount_code: "FESTIVE15",
    discount_name: "Festival Offer 15%",
    discount_type: DISCOUNT_TYPES.PERCENTAGE,
    discount_value: 15,
    minimum_quantity: null,
    maximum_discount: 1000,
    priority: 2,
    is_stackable: false,
    is_active: true,
    usage: "Festive celebration 15% showcase promotion (cap ₹1,000)",
  },
  {
    id: 3,
    discount_code: "SHIRT100",
    discount_name: "Shirt Discount ₹100",
    discount_type: DISCOUNT_TYPES.FIXED_AMOUNT,
    discount_value: 100,
    minimum_quantity: 1,
    maximum_discount: null,
    priority: 3,
    is_stackable: false,
    is_active: true,
    usage: "Flat ₹100 instant deduction on shirt purchases (min qty 1)",
  },
  {
    id: 4,
    discount_code: "BUY2GET10",
    discount_name: "Buy 2 Get 10% Off",
    discount_type: DISCOUNT_TYPES.PERCENTAGE,
    discount_value: 10,
    minimum_quantity: 2,
    maximum_discount: 300,
    priority: 4,
    is_stackable: false,
    is_active: true,
    usage: "Multi-item bundle offer: buy 2+ items for 10% off (cap ₹300)",
  },
  {
    id: 5,
    discount_code: "CLEARANCE20",
    discount_name: "Clearance Sale 20%",
    discount_type: DISCOUNT_TYPES.PERCENTAGE,
    discount_value: 20,
    minimum_quantity: null,
    maximum_discount: 2000,
    priority: 5,
    is_stackable: false,
    is_active: true,
    usage: "Clearance stock markdown 20% off (cap ₹2,000)",
  },
  {
    id: 6,
    discount_code: "FLAT200",
    discount_name: "Flat ₹200 Discount",
    discount_type: DISCOUNT_TYPES.FIXED_AMOUNT,
    discount_value: 200,
    minimum_quantity: null,
    maximum_discount: null,
    priority: 6,
    is_stackable: false,
    is_active: true,
    usage: "Flat ₹200 cash rebate at billing counter (no max cap)",
  },
  {
    id: 7,
    discount_code: "KIDS5",
    discount_name: "Kids Wear 5% Off",
    discount_type: DISCOUNT_TYPES.PERCENTAGE,
    discount_value: 5,
    minimum_quantity: null,
    maximum_discount: 250,
    priority: 7,
    is_stackable: false,
    is_active: true,
    usage: "Kids collection 5% promotional discount (cap ₹250)",
  },
  {
    id: 8,
    discount_code: "FABRIC50",
    discount_name: "Fabric Discount ₹50",
    discount_type: DISCOUNT_TYPES.FIXED_AMOUNT,
    discount_value: 50,
    minimum_quantity: 2,
    maximum_discount: null,
    priority: 8,
    is_stackable: false,
    is_active: true,
    usage: "Flat ₹50 off on fabric orders of 2+ units",
  },
];

/**
 * Derive uppercase discount code matching backend utils/discount.utils.js
 */
export const generateDiscountCodeFromName = (name = "", type = null, value = null) => {
  if (name && typeof name === "string" && name.trim()) {
    const cleaned = name
      .trim()
      .replace(/['’%₹]/g, "")
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 50);
    if (cleaned) return cleaned;
  }

  if (value !== null && value !== undefined && value !== "") {
    const num = Number(value);
    if (!Number.isNaN(num)) {
      const normalizedType = String(type || "").toUpperCase();
      return normalizedType === DISCOUNT_TYPES.FIXED_AMOUNT
        ? `FLAT_${num}`.replace(/[^A-Z0-9_]/g, "_").slice(0, 50)
        : `DISC_${num}`.replace(/[^A-Z0-9_]/g, "_").slice(0, 50);
    }
  }

  return "";
};

export const formatCurrency = (val) => {
  if (val === null || val === undefined || val === "" || Number.isNaN(Number(val))) {
    return "₹0.00";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(val));
};

export const formatCompactNumber = (val) => {
  if (val === null || val === undefined || val === "" || Number.isNaN(Number(val))) return "0";
  const num = Number(val);
  return num % 1 === 0 ? String(num) : String(Number(num.toFixed(2)));
};

export const formatDiscountValue = (type, value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  const num = Number(value);
  if (String(type).toUpperCase() === DISCOUNT_TYPES.FIXED_AMOUNT) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(num);
  }
  return `${formatCompactNumber(num)}%`;
};

export const computeCampaignStatusClient = (discount = {}) => {
  if (discount.campaign_status) return discount.campaign_status;
  if (!discount.is_active) return CAMPAIGN_STATUSES.INACTIVE;
  const now = Date.now();
  if (discount.start_at && new Date(discount.start_at).getTime() > now) {
    return CAMPAIGN_STATUSES.UPCOMING;
  }
  if (discount.end_at && new Date(discount.end_at).getTime() < now) {
    return CAMPAIGN_STATUSES.EXPIRED;
  }
  return CAMPAIGN_STATUSES.ACTIVE;
};

export const getCampaignStatusMeta = (status) => {
  switch (String(status || "").toUpperCase()) {
    case CAMPAIGN_STATUSES.ACTIVE:
      return {
        label: "Live Now",
        shortLabel: "Live",
        dotColor: "bg-emerald-500",
        pillClass:
          "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
      };
    case CAMPAIGN_STATUSES.UPCOMING:
      return {
        label: "Scheduled",
        shortLabel: "Upcoming",
        dotColor: "bg-sky-500",
        pillClass:
          "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
      };
    case CAMPAIGN_STATUSES.EXPIRED:
      return {
        label: "Expired",
        shortLabel: "Expired",
        dotColor: "bg-amber-500",
        pillClass:
          "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
      };
    default:
      return {
        label: "Paused",
        shortLabel: "Inactive",
        dotColor: "bg-rose-500",
        pillClass:
          "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
      };
  }
};

export const formatDateTimeDisplay = (val) => {
  if (!val) return "Always";
  try {
    return new Date(val).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(val);
  }
};

/**
 * Convert ISO timestamp into YYYY-MM-DDTHH:mm in the user's local timezone for <input type="datetime-local">
 */
export const toLocalDateTimeInput = (isoVal) => {
  if (!isoVal) return "";
  const d = new Date(isoVal);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

/**
 * Convert <input type="datetime-local"> value into ISO-8601 UTC string (or null when cleared)
 */
export const fromLocalDateTimeInput = (localStr) => {
  if (!localStr || !String(localStr).trim()) return null;
  const d = new Date(localStr);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
};

/**
 * Fast local single-rule simulation fallback matching discount.service.js evaluateSingleDiscount
 */
export const calculateDiscountLocal = ({
  amount = 0,
  quantity = 1,
  discount_type = DISCOUNT_TYPES.PERCENTAGE,
  discount_value = 0,
  minimum_quantity = null,
  maximum_discount = null,
  is_active = true,
  start_at = null,
  end_at = null,
  as_of = null,
}) => {
  const amt = Math.max(0, Number(amount) || 0);
  const qty = Math.max(1, Number(quantity) || 1);
  const val = Math.max(0, Number(discount_value) || 0);
  const minQty = minimum_quantity !== null && minimum_quantity !== "" ? Number(minimum_quantity) : null;
  const maxCap = maximum_discount !== null && maximum_discount !== "" ? Number(maximum_discount) : null;
  const now = as_of ? new Date(as_of).getTime() : Date.now();

  const inapplicable = (reason) => ({
    original_amount: Number(amt.toFixed(2)),
    quantity: qty,
    discount_type,
    discount_value: val,
    raw_discount: 0,
    applied_discount: 0,
    maximum_discount_cap: maxCap,
    final_amount: Number(amt.toFixed(2)),
    savings_percentage: 0,
    is_applicable: false,
    reason_inapplicable: reason,
  });

  if (!is_active) return inapplicable("Discount is inactive");
  if (start_at && new Date(start_at).getTime() > now) {
    return inapplicable("Discount campaign has not started yet");
  }
  if (end_at && new Date(end_at).getTime() < now) {
    return inapplicable("Discount campaign has expired");
  }
  if (minQty !== null && qty < minQty) {
    return inapplicable(`Minimum quantity of ${minQty} required (provided: ${qty})`);
  }

  const rawDiscount =
    String(discount_type).toUpperCase() === DISCOUNT_TYPES.PERCENTAGE
      ? Number(((amt * val) / 100).toFixed(2))
      : Number(val.toFixed(2));

  let applied = rawDiscount;
  if (maxCap !== null && applied > maxCap) {
    applied = Number(maxCap.toFixed(2));
  }
  applied = Math.min(applied, amt);

  const finalAmount = Number((amt - applied).toFixed(2));
  const savingsPct = amt > 0 ? Number(((applied / amt) * 100).toFixed(2)) : 0;

  return {
    original_amount: Number(amt.toFixed(2)),
    quantity: qty,
    discount_type,
    discount_value: val,
    raw_discount: rawDiscount,
    applied_discount: applied,
    maximum_discount_cap: maxCap,
    final_amount: finalAmount,
    savings_percentage: savingsPct,
    is_applicable: true,
  };
};

export const getDiscountErrorMessage = (error, fallback = "Operation failed") => {
  const data = error?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const first = data.errors[0];
    if (typeof first === "string") return first;
    if (first?.message) return first.message;
  }
  return data?.message || error?.message || fallback;
};
