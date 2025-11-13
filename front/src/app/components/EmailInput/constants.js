import i18next from 'i18next';

export const ERROR_IDS = {
  REQUIRED: 'required',
  INVALID: 'invalid',
  MAX_QUANTITY: 'quantity',
  EXISTS: 'exists'
};

export const ERRORS = {
  [ERROR_IDS.REQUIRED]: { type: ERROR_IDS.REQUIRED, message: i18next.t(`EmailError:${ERROR_IDS.REQUIRED}`) },
  [ERROR_IDS.INVALID]: { type: ERROR_IDS.INVALID, message: i18next.t(`EmailError:${ERROR_IDS.INVALID}`) },
  [ERROR_IDS.MAX_QUANTITY]: {
    type: ERROR_IDS.MAX_QUANTITY,
    message: i18next.t(`EmailError:${ERROR_IDS.MAX_QUANTITY}`)
  },
  [ERROR_IDS.EXISTS]: { type: ERROR_IDS.EXISTS, message: i18next.t(`EmailError:${ERROR_IDS.EXISTS}`) }
};
