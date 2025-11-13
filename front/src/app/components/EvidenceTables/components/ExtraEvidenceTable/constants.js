import i18next from 'i18next';

import { EXTRA_EVIDENCE_STATUS_FILTER } from '#constants/Filters/EvidencesStatus';

export const PAGE_SIZE = 5;

export const SEARCH_GROUP = {
  placeholder: i18next.t('ExtraEvidence:searchBarPlaceholder'),
  values: [
    {
      field: 'evidenceType.typeFields.type'
    },
    {
      field: 'evidenceType.typeFields.detail'
    }
  ]
};

export const FILTER_GROUP = [EXTRA_EVIDENCE_STATUS_FILTER];
