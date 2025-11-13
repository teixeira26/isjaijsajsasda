/* eslint-disable id-length */
export const PAYMENT_TYPES = {
  ACCOUNT_MONEY: 'account_money',
  TICKET: 'ticket',
  BANK_TRANSFER: 'bank_transfer',
  ATM: 'atm',
  CREDIT_CARD: 'credit_card',
  DEBIT_CARD: 'debit_card',
  PREPAID_CARD: 'prepaid_card',
  DIGITAL_CURRENCY: 'digital_currency',
  DIGITAL_WALLET: 'digital_wallet',
  VOUCHER_CARD: 'voucher_card',
  CRYPTO_TRANSFER: 'crypto_transfer'
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  AUTHORIZED: 'authorized',
  IN_PROCESS: 'in_process',
  IN_MEDIATION: 'in_mediation',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
  CHARGED_BACK: 'charged_back'
};

export const PAYMENT_STATUS_DETAILS = {
  ACCREDITED: 'accredited',
  PENDING_CONTINGENCY: 'pending_contingency',
  PENDING_REVIEW_MANUAL: 'pending_review_manual',
  CC_REJECTED_BAD_FILLED_DATE: 'cc_rejected_bad_filled_date',
  CC_REJECTED_BAD_FILLED_OTHER: 'cc_rejected_bad_filled_other',
  CC_REJECTED_BAD_FILLED_SECURITY_CODE: 'cc_rejected_bad_filled_security_code',
  CC_REJECTED_BLACKLIST: 'cc_rejected_blacklist',
  CC_REJECTED_CALL_FOR_AUTHORIZE: 'cc_rejected_call_for_authorize',
  CC_REJECTED_CARD_DISABLED: 'cc_rejected_card_disabled',
  CC_REJECTED_DUPLICATED_PAYMENT: 'cc_rejected_duplicated_payment',
  CC_REJECTED_HIGH_RISK: 'cc_rejected_high_risk',
  CC_REJECTED_INSUFFICIENT_AMOUNT: 'cc_rejected_insufficient_amount',
  CC_REJECTED_INVALID_INSTALLMENTS: 'cc_rejected_invalid_installments',
  CC_REJECTED_MAX_ATTEMPTS: 'cc_rejected_max_attempts',
  CC_REJECTED_OTHER_REASON: 'cc_rejected_other_reason'
};

export const AUTHORIZED_PAYMENT_STATUS = {
  SCHEDULED: 'scheduled',
  PROCESSED: 'processed',
  RECYCLING: 'recycling',
  CANCELLED: 'cancelled'
};

export const RECURRING_PAYMENT_VALIDATION = 'Recurring payment validation';
