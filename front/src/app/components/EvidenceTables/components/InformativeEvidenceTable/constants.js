import i18next from 'i18next';

import { INFORMATIVE_EVIDENCE_STATUS_FILTER } from '#constants/Filters/EvidencesStatus';

export const PAGE_SIZE = 5;

export const SEARCH_GROUP = {
  placeholder: i18next.t('InformativeEvidence:searchBarPlaceholder'),
  values: [
    {
      field: 'evidenceType.typeFields.addressee'
    },
    {
      field: 'evidenceType.typeFields.order'
    }
  ]
};

export const FILTER_GROUP = [INFORMATIVE_EVIDENCE_STATUS_FILTER];
