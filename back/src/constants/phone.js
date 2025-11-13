export const CHILEAN_PHONE = {
  regex: /(\d{2})(\d{1})(\d{4})(\d{4})$/,
  format: match => `+${match[1]} ${match[2]} ${match[3]} ${match[4]}`
};
