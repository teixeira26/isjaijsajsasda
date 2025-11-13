import { capitalize, isString } from '@Zerf-dev/utils';
import i18next from 'i18next';

import { removeEmptyValuesFromArray, convertToLink } from '#utils/array';
import { modifyTime } from '#utils/date';
import { isFile } from '#utils/file';
import { removeEmptyObjects } from '#utils/object';
import { sanitizeArray } from '#utils/sanitizer';
import {
  DEFAULT_HOUR_AND_MIN,
  EVIDENCES_TYPE,
  PJN_EVIDENCE_GET_EXTRA_PDFS_URLS
} from '#constants/pjn/evidences';

const witnessesDataMapper = witnesses =>
  witnesses.map(({ part, diligenceStatus, ...witnessData }) => ({
    ...witnessData,
    part: part?.value,
    diligenceStatus: diligenceStatus?.value
  }));

const expertEvidenceMapper = ({ nameAndSurname, email, contactNumber, freeField, ...data }) => ({
  expertData: {
    nameAndSurname,
    email,
    contactNumber,
    freeField
  },
  ...data
});

const testimonialEvidenceMapper = ({
  date,
  time,
  witnessesData,
  audienceLink,
  callNumber,
  extraDocumentUrl,
  ...data
}) => ({
  ...data,
  audienceLink: audienceLink && convertToLink(audienceLink),
  audienceDate: date ? modifyTime(date, time || DEFAULT_HOUR_AND_MIN) : null,
  extraDocumentUrl: isString(extraDocumentUrl) ? extraDocumentUrl : '',
  witnessesData: witnessesDataMapper(sanitizeArray(witnessesData)),
  callNumber: callNumber?.value
});

export const evidenceTypeMapper = {
  [EVIDENCES_TYPE.EXPERT]: expertEvidenceMapper,
  [EVIDENCES_TYPE.TESTIMONY]: testimonialEvidenceMapper
};

const getExtraPdfFields = (fields, evidenceType) => {
  const extraPdf = PJN_EVIDENCE_GET_EXTRA_PDFS_URLS[evidenceType]?.(fields);
  return (
    isFile(extraPdf?.value) && {
      file: extraPdf?.value,
      getFieldToUpdate: value => ({
        evidenceType: { typeFields: { [extraPdf?.name]: value } }
      })
    }
  );
};

const getMainPdfFields = fields => {
  const pdf = fields?.pdfUrl;
  return (
    isFile(pdf) && {
      file: fields?.pdfUrl,
      getFieldToUpdate: value => ({ pdfUrl: value })
    }
  );
};

const getPdfsToUpload = (fields, evidenceType) => {
  const mainPdf = getMainPdfFields(fields);
  const extraPdf = getExtraPdfFields(fields, evidenceType);
  return removeEmptyValuesFromArray([mainPdf, extraPdf]);
};

export const evidenceMapper = ({ part, state, pdfUrl, evidenceType, ...data }) => ({
  part: part?.value,
  state: state?.value,
  pdfUrl: isString(pdfUrl) ? pdfUrl : '',
  evidenceType: {
    type: evidenceType?.value,
    typeFields: {
      ...removeEmptyObjects(evidenceTypeMapper?.[evidenceType?.value]?.(data) || data)
    }
  },
  pdfsToUpload: getPdfsToUpload({ pdfUrl, ...data }, evidenceType?.value)
});

const filterEvidenceByType =
  type =>
  (evidences = []) =>
    evidences?.filter(({ evidenceType }) => evidenceType === type);

export const getExpertEvidences = filterEvidenceByType(EVIDENCES_TYPE.EXPERT);
export const getTestimonialEvidences = filterEvidenceByType(EVIDENCES_TYPE.TESTIMONY);
export const getDocumentaryEvidences = filterEvidenceByType(EVIDENCES_TYPE.DOCUMENTARY);
export const getInformativeEvidences = filterEvidenceByType(EVIDENCES_TYPE.INFORMATIVE);
export const getOtherEvidences = filterEvidenceByType(EVIDENCES_TYPE.OTHER);

export const isPartWitness = part => witness => witness?.part?.id === part;

export const isPlaintiffWitness = isPartWitness(i18next.t('Part:plaintiff'));
export const isDefendantWitness = isPartWitness(i18next.t('Part:defendant'));
export const isOtherWitness = isPartWitness(i18next.t('Part:other'));

export const getCapitalizePartName = ({ part }) => {
  const participantName = part?.name?.toLowerCase();
  return part
    ? `${capitalize(part?.type.toLowerCase())} - ${participantName?.split(' ').map(capitalize).join(' ')}`
    : '-';
};
