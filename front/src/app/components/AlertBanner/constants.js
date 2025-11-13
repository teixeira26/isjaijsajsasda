import { ReactComponent as SuccessLogo } from '#assets/toast-success.svg';
import { ReactComponent as WarningLogo } from '#assets/toast-warning.svg';

export const BANNER_TYPES = {
  WARNING: 'warning',
  SUCCESS: 'success'
};

export const BANNER_LOGOS = {
  [BANNER_TYPES.WARNING]: WarningLogo,
  [BANNER_TYPES.SUCCESS]: SuccessLogo
};
