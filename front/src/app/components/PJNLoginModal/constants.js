import i18next from 'i18next';

import { ReactComponent as ErrorIcon } from '#assets/PJN-login-error.svg';
import { ReactComponent as FullFilledIcon } from '#assets/PJN-login-fullfilled.svg';
import loading from '#assets/loading.gif';

import styles from './styles.module.scss';

export const getPJNLoginStates = ({ errorAction = () => null, successAction = () => null }) => ({
  ERROR_MODAL: {
    icon: <ErrorIcon />,
    messageClass: styles.modalTextRed,
    message: i18next.t('PJNLoginError:message'),
    buttonClass: styles.errorButton,
    buttonLabel: i18next.t('PJNLoginError:connect'),
    onClick: errorAction
  },

  SUCCESS_MODAL: {
    icon: <FullFilledIcon />,
    messageClass: styles.modalText,
    message: i18next.t('PJNLoginSuccess:message'),
    buttonClass: styles.fullfilledButton,
    buttonLabel: i18next.t('PJNLoginSuccess:continue'),
    onClick: successAction
  },

  LOADING_MODAL: {
    iconClass: styles.iconLoading,
    icon: <img className={styles.animation} src={loading} />,
    messageClass: styles.modalText,
    message: i18next.t('PJNLoginLoading:message')
  }
});
