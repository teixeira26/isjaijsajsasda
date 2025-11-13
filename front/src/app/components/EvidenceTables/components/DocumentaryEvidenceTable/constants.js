import i18next from 'i18next';

export const PAGE_SIZE = 5;

export const SEARCH_GROUP = {
  placeholder: i18next.t('DocumentaryEvidence:searchBarPlaceholder'),
  values: [
    {
      field: 'evidenceType.typeFields.detail'
    }
  ]
};
