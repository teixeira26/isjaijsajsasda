import i18next from 'i18next';

import { ReactComponent as DoubleFile } from '#assets/double-file.svg';
import { ReactComponent as FileSearch } from '#assets/file-search.svg';

import styles from './styles.module.scss';

export const useEmptyFilesResult = hasSearchValue =>
  hasSearchValue
    ? {
        Icon: FileSearch,
        title: i18next.t('EmptyFilesResult:noResults'),
        subtitle: i18next.t('EmptyFilesResult:checkInformation'),
        iconClassName: styles.fileSearchIcon,
        titleClassName: styles.notFoundTitleText,
        subtitleClassName: styles.notFoundSubtitleText
      }
    : {
        Icon: DoubleFile,
        title: i18next.t('EmptyFilesResult:noFiles'),
        subtitle: i18next.t('EmptyFilesResult:checkInformation'),
        iconClassName: styles.doubleFileIcon,
        titleClassName: styles.emptyStateText,
        subtitleClassName: styles.emptyStateText
      };
