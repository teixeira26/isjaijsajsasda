import i18next from 'i18next';

import { LOGIN_ERROR_MESSAGES } from './constants';

export const getModalMessage = error =>
  LOGIN_ERROR_MESSAGES[error] || i18next.t('LoginError:title', { error });
