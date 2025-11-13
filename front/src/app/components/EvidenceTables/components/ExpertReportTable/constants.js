import i18next from 'i18next';

import { EXPERT_EVIDENCE_STATUS_FILTER } from '#constants/Filters/EvidencesStatus';

export const PAGE_SIZE = 5;

export const SEARCH_GROUP = {
  placeholder: i18next.t('ExpertReportTable:searchBarPlaceholder'),
  values: [
    {
      field: 'evidenceType.typeFields.points'
    },
    {
      field: 'evidenceType.typeFields.type'
    }
  ]
};

export const FILTER_GROUP = [EXPERT_EVIDENCE_STATUS_FILTER];
