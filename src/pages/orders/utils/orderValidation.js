// Centralized live validation rules and character limits for the Orders module.
// Limits are aligned with api-backend/models/Order.js and api-backend/models/Session.js.

export const ORDER_FIELD_LIMITS = {
  SEARCH_QUERY: 60,
  MENU_SEARCH: 80,
  CUSTOMER_NAME: 100,
  CUSTOMER_MOBILE: 10,
  ITEM_QUANTITY_MIN: 1,
  ITEM_QUANTITY_MAX: 1000,
  CANCEL_REASON: 200,
  CANCEL_COMMENT: 500,
  PAYMENT_REF: 100,
  PAYMENT_NOTE: 500,
  CASH_TENDERED_MAX: 10000000,
};

const CUSTOMER_NAME_REGEX = /^[A-Za-z\s.'-]+$/;
const PAYMENT_REF_REGEX = /^[A-Za-z0-9\-_/.@#:\s]+$/;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export function validateTableSelection(tableId) {
  if (!tableId || !String(tableId).trim()) {
    return "Please select a table for this order.";
  }
  return "";
}

export function validateCustomerName(value) {
  if (!value) return "";
  if (value.length > ORDER_FIELD_LIMITS.CUSTOMER_NAME) {
    return `Customer name cannot exceed ${ORDER_FIELD_LIMITS.CUSTOMER_NAME} characters.`;
  }
  if (value.trim().length === 0) {
    return "Customer name cannot contain only spaces.";
  }
  if (value.trim().length < 2) {
    return "Customer name must be at least 2 characters.";
  }
  if (!CUSTOMER_NAME_REGEX.test(value.trim())) {
    return "Only letters, spaces, dots (.), apostrophes ('), and hyphens (-) are allowed.";
  }
  return "";
}

/**
 * Validates customer mobile (optional).
 * Accepts optional `nonDigitAttempted` flag when non-numeric keys were just stripped/pasted.
 */
export function validateCustomerMobile(value, { nonDigitAttempted = false } = {}) {
  const str = String(value || "");
  if (/[^\d]/.test(str)) {
    return "Mobile number can contain digits (0-9) only.";
  }
  if (!str) {
    return nonDigitAttempted ? "Mobile number can contain digits (0-9) only." : "";
  }
  if (str.length < ORDER_FIELD_LIMITS.CUSTOMER_MOBILE) {
    return `Enter a valid 10-digit mobile number (${str.length}/10 digits).`;
  }
  if (str.length > ORDER_FIELD_LIMITS.CUSTOMER_MOBILE) {
    return `Mobile number cannot exceed ${ORDER_FIELD_LIMITS.CUSTOMER_MOBILE} digits.`;
  }
  if (!INDIAN_MOBILE_REGEX.test(str)) {
    return "Mobile number must start with 6, 7, 8, or 9.";
  }
  return "";
}

export function validateCancelReason(reason) {
  if (!reason || !String(reason).trim()) {
    return "Please select a cancellation reason.";
  }
  if (String(reason).length > ORDER_FIELD_LIMITS.CANCEL_REASON) {
    return `Reason cannot exceed ${ORDER_FIELD_LIMITS.CANCEL_REASON} characters.`;
  }
  return "";
}

export function validateCancelComment(comment, reason) {
  const str = String(comment || "");
  const trimmed = str.trim();
  const isOther = reason === "other";

  if (str.length > ORDER_FIELD_LIMITS.CANCEL_COMMENT) {
    return `Comment cannot exceed ${ORDER_FIELD_LIMITS.CANCEL_COMMENT} characters.`;
  }
  if (isOther && trimmed.length === 0) {
    return "Comment is required when 'Other' reason is selected.";
  }
  if (isOther && trimmed.length < 3) {
    return `Please enter at least 3 characters (${trimmed.length}/3).`;
  }
  if (!isOther && str.length > 0 && trimmed.length === 0) {
    return "Comment cannot contain only spaces.";
  }
  return "";
}

export function validatePaymentRef(value) {
  const str = String(value || "");
  if (!str) return "";
  if (str.length > ORDER_FIELD_LIMITS.PAYMENT_REF) {
    return `Payment reference cannot exceed ${ORDER_FIELD_LIMITS.PAYMENT_REF} characters.`;
  }
  if (str.trim().length === 0) {
    return "Payment reference cannot contain only spaces.";
  }
  if (str.trim().length < 3) {
    return `Payment reference must be at least 3 characters (${str.trim().length}/3).`;
  }
  if (!PAYMENT_REF_REGEX.test(str.trim())) {
    return "Use only letters, numbers, spaces, and - _ / . @ # : characters.";
  }
  return "";
}

export function validatePaymentNote(value) {
  const str = String(value || "");
  if (!str) return "";
  if (str.length > ORDER_FIELD_LIMITS.PAYMENT_NOTE) {
    return `Payment note cannot exceed ${ORDER_FIELD_LIMITS.PAYMENT_NOTE} characters.`;
  }
  if (str.trim().length === 0) {
    return "Payment note cannot contain only spaces.";
  }
  return "";
}

export function validateItemQuantity(qty) {
  const num = Number(qty);
  if (Number.isNaN(num) || !Number.isInteger(num) || num < 0) {
    return "Quantity must be a valid whole number.";
  }
  if (num > ORDER_FIELD_LIMITS.ITEM_QUANTITY_MAX) {
    return `Quantity cannot exceed ${ORDER_FIELD_LIMITS.ITEM_QUANTITY_MAX} per item.`;
  }
  return "";
}

export function validateFlatDiscount(value, subtotal) {
  if (value === "" || value === null || value === undefined) return "";
  const num = Number(value);
  if (Number.isNaN(num)) {
    return "Please enter a valid discount amount.";
  }
  if (num < 0) {
    return "Discount cannot be negative.";
  }
  if (num > subtotal) {
    return `Discount cannot exceed subtotal (₹${subtotal}).`;
  }
  return "";
}

export function validateCashTendered(value, netTotal) {
  if (value === "" || value === null || value === undefined) return "";
  const num = Number(value);
  if (Number.isNaN(num)) {
    return "Please enter a valid cash amount.";
  }
  if (num < 0) {
    return "Cash received cannot be negative.";
  }
  if (num > ORDER_FIELD_LIMITS.CASH_TENDERED_MAX) {
    return `Cash amount cannot exceed ₹${ORDER_FIELD_LIMITS.CASH_TENDERED_MAX.toLocaleString("en-IN")}.`;
  }
  if (num < netTotal) {
    return `Cash received is ₹${Math.round(netTotal - num)} short of bill total.`;
  }
  return "";
}
