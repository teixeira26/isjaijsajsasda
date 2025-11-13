/* eslint-disable id-length */
export const PUBLIC_FILE_RESPONSE_MSG_REGEX = /<span class="ui-messages-info-summary">(.*)<\/span>/;
export const PUBLIC_FILE_RESPONSE_MSG_ERROR_REGEX = /<span class="ui-messages-error-summary">(.*)<\/span>/;

export const PUBLIC_FILE_NOT_FOUND = /Expediente inexistente o no disponible para su consulta pública/;
export const PUBLIC_FILE_CAPTCHA_NOT_COMPLETED =
  /Se debe completar el campo verificador para poder realizar la consulta/;
export const PUBLIC_FILE_CHOOSE_JURISDICTION = /Se debe seleccionar una jurisdiccion/;
export const PUBLIC_FILE_NUMBER_GREATER_THAN_ZERO = /El número debe ser mayor a 0/;
export const PUBLIC_FILE_YEAR_FORMAT_ERROR = /El año debe poseer el formato de 4 dígitos/;
