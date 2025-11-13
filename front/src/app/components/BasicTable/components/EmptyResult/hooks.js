import i18next from 'i18next';

import { ReactComponent as DoubleFile } from '#assets/double-file.svg';
import { ReactComponent as FileSearch } from '#assets/file-search.svg';

export const useEmptyFilesResult = (hasSearchValue, name) =>
  hasSearchValue
    ? {
        Icon: FileSearch,
        title: i18next.t('EmptyResult:noResults'),
        subtitle: i18next.t('EmptyResult:checkInformation'),
        iconClassName: 'w-[90px] h-24 mr-3',
        titleClassName: 'text-neutral-700',
        subtitleClassName: 'text-miniShaft'
      }
    : {
        Icon: DoubleFile,
        title: i18next.t('EmptyResult:noFiles', { name: name?.toLowerCase() }),
        subtitle: i18next.t('EmptyResult:checkInformation'),
        iconClassName: 'w-25 h-25 mr-3',
        titleClassName: 'text-neutral-500',
        subtitleClassName: 'text-neutral-500'
      };
