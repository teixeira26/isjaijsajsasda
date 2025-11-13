// TODO: Update EMAIL_REGEX in utils repo
export const EMAIL_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,6})+$/;

export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/;

export const NUMBER_REGEX = /([^0-9,])+/;

export const CUIT_REGEX = /^(20|23|24|27|30|33|34)([0-9]{9})$/;

export const ARGENTINA_PHONE = /^(?:(?:00)?549?)?0?(?:11|15|[2368]\d)(?:(?=\d{0,2}15)\d{2})??\d{8}$/;

export const WHITESPACE_REGEX = /\s+/;
