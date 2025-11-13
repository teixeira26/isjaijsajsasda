/* eslint-disable no-underscore-dangle */
import { isArray } from '@Zerf-dev/utils';

import { mongoose } from '../../db.js';

import { getFieldIfExists, isShallowObject } from '#utils/object/index.js';
import { buildDateAndHour } from '#utils/date/index.js';
import { PJN_EVIDENCE_TYPE } from '#constants/pjn/evidences.js';
import { getPdfLocalUrl } from '#utils/pdf.js';
import { ENTITIES_WITH_PDF } from '#constants/files.js';
import { isValidId } from '#helpers/mongo.js';

const PDFS_FIELDS = ['expertiseObjection', 'bodyPdfUrl'];

const getMappedUrls = (typeFields, entityId) =>
  PDFS_FIELDS.reduce(
    (acc, field) => ({
      ...acc,
      ...getFieldIfExists(typeFields._doc[field], field, aValue =>
        getPdfLocalUrl({ pdfUrl: aValue, entity: ENTITIES_WITH_PDF.EVIDENCES, entityId })
      )
    }),
    {}
  );

const mapPart = ({ _id, name, type }) => ({
  id: _id,
  name,
  type
});

export const mapPjnEvidence = ({ id, part, state, pdfUrl, evidenceType: { type, typeFields } }) => ({
  id,
  part: part && mapPart(part),
  state,
  pdfUrl: getPdfLocalUrl({ pdfUrl, entity: ENTITIES_WITH_PDF.EVIDENCES, entityId: id }),
  evidenceType: type,
  ...(typeFields?._doc
    ? {
        ...typeFields._doc,
        ...getMappedUrls(typeFields, id),
        ...getFieldIfExists(typeFields._doc?.audienceDate, 'audienceDate', value => buildDateAndHour(value)),
        ...getFieldIfExists(typeFields._doc?.witnessesData, 'witnessesData', witnesses =>
          witnesses.map(witness => ({ ...witness?._doc, part: witness.part && mapPart(witness.part) }))
        )
      }
    : {})
});

export const getWitnessesNames = (witnessesData = []) =>
  witnessesData.map(witnessData => witnessData.nameAndSurname).join(', ');

// eslint-disable-next-line id-length
export const EVIDENCE_EVENT_GET_FIELDS_PER_TYPE = {
  [PJN_EVIDENCE_TYPE.EXPERT]: ({ type, points }) => ({ type, points }),
  [PJN_EVIDENCE_TYPE.INFORMATIVE]: ({ addressee, order }) => ({ addressee, order }),
  [PJN_EVIDENCE_TYPE.TESTIMONY]: ({ callNumber, witnessesData }) => ({
    callNumber,
    witnessesNames: getWitnessesNames(witnessesData)
  }),
  [PJN_EVIDENCE_TYPE.OTHER]: ({ detail }) => ({ detail }),
  [PJN_EVIDENCE_TYPE.DOCUMENTARY]: ({ detail }) => ({ detail })
};

export const mapLegalEvidenceToEvent = ({ evidenceType: { type, typeFields } }) => ({
  ...EVIDENCE_EVENT_GET_FIELDS_PER_TYPE[type](typeFields),
  evidenceType: type
});

export const convertParts = query => {
  if (isArray(query)) {
    return query.map(convertParts);
  } else if (isShallowObject(query)) {
    return Object.entries(query).reduce((acc, [key, value]) => {
      if (key === 'part') {
        acc.part = isValidId(value) ? new mongoose.Types.ObjectId(value) : value;
      } else {
        acc[key] = convertParts(value);
      }
      return acc;
    }, {});
  }

  return query;
};
