import i18next from 'i18next';

import { ReactComponent as Import } from '#assets/import-file.svg';
import { ReactComponent as Error } from '#assets/modal-error.svg';
import { ReactComponent as Success } from '#assets/success-modal.svg';
import loadingAnimation from '#assets/loading.gif';

import { BUTTON_IDS, STATE_KEYS } from './constants';
import styles from './styles.module.scss';

export const getImportButtons = ({ importAction, cancelAction }) => [
  {
    key: BUTTON_IDS.CANCEL,
    className: styles.cancelButton,
    buttonChildren: i18next.t(`PJNImportFileModal:${BUTTON_IDS.CANCEL}`),
    onClick: cancelAction,
    type: 'button'
  },
  {
    key: BUTTON_IDS.IMPORT,
    className: styles.importButton,
    buttonChildren: i18next.t(`PJNImportFileModal:${BUTTON_IDS.IMPORT}`),
    onClick: importAction,
    type: 'button'
  }
];

export const getErrorButtons = ({ importAction, cancelAction }) => [
  {
    key: BUTTON_IDS.CANCEL,
    className: styles.cancelButton,
    buttonChildren: i18next.t(`PJNImportFileModal:${BUTTON_IDS.CANCEL}`),
    onClick: cancelAction,
    type: 'button'
  },
  {
    key: BUTTON_IDS.IMPORT,
    className: styles.errorButton,
    buttonChildren: i18next.t(`PJNImportFileModal:${BUTTON_IDS.IMPORT}`),
    onClick: importAction,
    type: 'button'
  }
];

export const getPJNImportFileState = ({ importButtons, errorButtons }) => ({
  [STATE_KEYS.DEFAULT]: {
    Icon: Import,
    message: i18next.t('PJNImportFileModal:importMessage'),
    buttons: importButtons
  },
  [STATE_KEYS.ERROR]: {
    Icon: Error,
    message: i18next.t('PJNImportFileModal:errorMessage'),
    buttons: errorButtons
  },
  [STATE_KEYS.SUCCESS]: {
    Icon: Success,
    message: i18next.t('PJNImportFileModal:successMessage')
  },
  [STATE_KEYS.LOADING]: {
    iconClassName: styles.iconLoading,
    Icon: () => <img className={styles.animation} src={loadingAnimation} />,
    message: i18next.t('PJNImportFileModal:loadingMessage')
  }
});

export const getModalState = (states, { error, success, loading }) =>
  states[
    Object.keys({ error, success, loading })[
      Object.values({ error, success, loading }).findIndex(bool => !!bool)
    ]
  ] || states[STATE_KEYS.DEFAULT];
