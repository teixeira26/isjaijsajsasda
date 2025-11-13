import i18next from 'i18next';

import { FILTER_TYPES } from '#components/FilterButton/constants';
import { mapJurisdictionOptions } from '#models/pjnEvidence';

export const getJurisdictionsFilters = jurisdictionOptions => ({
  label: i18next.t('FileJurisdiction:groupName'),
  field: 'caseType.typeFields.jurisdiction',
  type: FILTER_TYPES.CHECKBOX,
  innerContainerClassName:
    'flex flex-col !max-h-128 !w-128 !overflow-auto border-t-[1.5px] -ml-[335px] rounded-md !-mt-[0.1rem] !z-50',
  options: mapJurisdictionOptions(jurisdictionOptions)
});
