import { queryBuilder } from '#models/query';
import { CASES_TYPES, COLLECTIONS, LIST_FIELD_TYPE } from '#constants/legalCases';
import { PJN_ACTION_TYPE_VALUES } from '#constants/pjn/action';
import { MONGO_KEYS } from '#constants/query';

const getRequestParams =
  pjnActionTypeValues =>
  (id, query = {}) => ({
    id,
    caseType: CASES_TYPES.PJN_FILE,
    listFieldType: LIST_FIELD_TYPE.ACTIONS,
    ...queryBuilder({
      collection: COLLECTIONS.PJN_ACTIONS,
      type: {
        [MONGO_KEYS.IN]: pjnActionTypeValues
      },
      ...query
    })
  });

export const getRequestParamsNormal = getRequestParams([
  PJN_ACTION_TYPE_VALUES.ADDED,
  PJN_ACTION_TYPE_VALUES.INCORPORATED
]);

export const getRequestParamsDigital = getRequestParams([PJN_ACTION_TYPE_VALUES.DIGITAL_DOCUMENT]);
