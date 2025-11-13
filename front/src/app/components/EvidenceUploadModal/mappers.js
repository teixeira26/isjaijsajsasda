import { convertStringToDate } from '#utils/date';
import { removeEmptyValues } from '#utils/object';
import { CALL_NUMBER_OPTIONS } from '#constants/SelectOptions/callNumber';
import { DILIGENCE_STATUS_OPTIONS } from '#constants/SelectOptions/diligenceStatus';
import { EVIDENCE_TABLES_OPTIONS } from '#constants/SelectOptions/evidenceTables';
import { PART_OPTIONS } from '#constants/SelectOptions/parts';

import { FILE_STATE_OPTIONS } from './constants';
import { getSelectOption } from './utils';

// eslint-disable-next-line no-unused-vars
const mapWitnessData = ({ part, diligenceStatus, pdfUrl, ...otherFields }) => ({
  part: getSelectOption(part, PART_OPTIONS),
  diligenceStatus: getSelectOption(diligenceStatus, DILIGENCE_STATUS_OPTIONS),
  ...otherFields
});

export const mapEvidence = ({
  part,
  state,
  expertData,
  evidenceType,
  callNumber,
  witnessesData,
  audienceDate,
  ...otherFields
}) =>
  removeEmptyValues({
    ...otherFields,
    ...(expertData || {}),
    state: getSelectOption(state, FILE_STATE_OPTIONS?.[evidenceType]),
    part: getSelectOption(part, PART_OPTIONS),
    evidenceType: getSelectOption(evidenceType, EVIDENCE_TABLES_OPTIONS),
    witnessesData: witnessesData?.map(mapWitnessData),
    callNumber: getSelectOption(callNumber, CALL_NUMBER_OPTIONS),
    date: audienceDate && convertStringToDate(audienceDate),
    time: audienceDate && {
      hour: convertStringToDate(audienceDate).getHours(),
      minute: convertStringToDate(audienceDate).getMinutes()
    }
  });
