import i18next from 'i18next';

import { CALL_NUMBER_FILTERS } from '#constants/Filters/callNumber';

export const PAGE_SIZE = 5;

export const SEARCH_GROUP = {
  placeholder: i18next.t('TestimonialEvidence:searchBarPlaceholder'),
  values: [
    {
      field: 'evidenceType.typeFields.witnessesData.nameAndSurname'
    }
  ]
};

export const FILTER_GROUP = [CALL_NUMBER_FILTERS];
