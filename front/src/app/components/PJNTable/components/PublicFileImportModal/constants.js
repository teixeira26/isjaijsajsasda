import i18next from 'i18next';

import { CASE_SEARCH_RESULTS } from '#constants/legalCases';
import { ReactComponent as FileFoundIcon } from '#assets/file-ok.svg';
import { ReactComponent as FileNotFoundIcon } from '#assets/file-search.svg';

import styles from './styles.module.scss';

export const ADD_PUBLIC_FILE_FORM_IDS = {
  NUMBER: 'number',
  YEAR: 'year',
  JURISDICTION: 'jurisdiction'
};

export const RESULT_TO_PROPS = {
  [CASE_SEARCH_RESULTS.PUBLIC_AND_ADDED]: {
    topText: i18next.t('PublicFileImport:publicFileInTable'),
    bottomText: i18next.t('PublicFileImport:youCanSeeIt'),
    buttonText: i18next.t('PublicFileImport:seeFile'),
    icon: () => <FileFoundIcon className={styles.fileOkIcon} />
  },
  [CASE_SEARCH_RESULTS.RELATED]: {
    topText: i18next.t('PublicFileImport:fileInTable'),
    bottomText: i18next.t('PublicFileImport:youCanSeeIt'),
    buttonText: i18next.t('PublicFileImport:seeFile'),
    icon: () => <FileFoundIcon className={styles.fileOkIcon} />
  },
  [CASE_SEARCH_RESULTS.NOT_FOUND]: {
    topText: i18next.t('PublicFileImport:notFound'),
    bottomText: i18next.t('PublicFileImport:checkInformation'),
    icon: () => <FileNotFoundIcon className={styles.fileNotFoundIcon} />
  },
  [CASE_SEARCH_RESULTS.PUBLIC]: {
    buttonText: i18next.t('PublicFileImport:add')
  }
};
