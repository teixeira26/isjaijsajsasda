/* eslint-disable id-length */
import { arrayOfIndexes } from '@Zerf-dev/utils';

import { isEmpty } from '#utils/array/index.js';
import { getFieldIfExists, getFieldIfIsNotAnEmptyArray } from '#utils/object/index.js';
import { getAllMatchedStrings } from '#utils/regex.js';
import {
  getInnerHTML,
  getResponseElementBySelector,
  getResponseElementsBySelector
} from '#utils/scraping.js';
import { PjnParticipant } from '#models/pjn/pjnParticipant.js';
import { PjnExpert } from '#models/pjn/pjnExpert.js';
import { EXTRA_PARTICIPANT_FIELDS, PARTICIPANT_PARENT_ROW_FIELDS_REGEX } from '#regex/pjn/participants.js';
import {
  getExtraParticipantsSelector,
  INTERVENING_PARTICIPANTS_SELECTOR,
  PARTICIPANTS_TABLE_PAGE_NUMBER_SELECTOR
} from '#selectors/pjn/participants.js';
import { getFileParticipantsByPageRequest, getFileParticipantsRequest } from '#scrapers/pjn/participants.js';
import { getChildrenRowFields, getParentRowFields } from '#mappers/pjn/participants.js';
import {
  EXTRA_PARTICIPANT_CREATION_FUNCTION,
  EXTRA_PARTICIPANT_FIELDS_NAMES,
  EXTRA_PARTICIPANT_TYPE
} from '#constants/pjn/participants.js';
import { findOneEntityAndInsertIfNotExists } from '#utils/mongoose.js';
import { PjnProsecutor } from '#models/pjn/pjnProsecutors.js';
import { composePromises } from '#utils/promises.js';

export const sortParticipants = participants => {
  const parentParticipants = participants.filter(participant => !participant.parentRow);

  return parentParticipants.reduce(
    (acc, parentParticipant) => [
      ...acc,
      parentParticipant,
      ...participants.filter(participant => participant.parentRow?.toString?.() === parentParticipant.id)
    ],
    []
  );
};

const mapInterveningParticipants = participantRow => {
  const parentRowFields = getAllMatchedStrings(
    getInnerHTML(participantRow),
    PARTICIPANT_PARENT_ROW_FIELDS_REGEX
  );
  return isEmpty(parentRowFields)
    ? getChildrenRowFields(participantRow)
    : getParentRowFields(parentRowFields);
};

const getParticipantsFieldsOfParentRow = (pjnFile, currentRow) => {
  const parentParticipant = { pjnFile: pjnFile.id, ...currentRow };
  return { parentParticipant, currentParticipant: parentParticipant };
};
const getParticipantsFieldsOfChildrenRow = (pjnFile, currentRow, previousParentRow) => ({
  parentParticipant: previousParentRow,
  currentParticipant: { pjnFile: pjnFile.id, ...currentRow, parentRow: previousParentRow }
});

const getInterveningParticipantsFromResponse = (response, pjnFile) => {
  const interveningParticipants = getResponseElementsBySelector(response, INTERVENING_PARTICIPANTS_SELECTOR);
  return [...interveningParticipants].map(mapInterveningParticipants).reduce(
    ({ previousParentRow, acc }, currentRow) => {
      const { parentParticipant, currentParticipant } = currentRow.isParentRow
        ? getParticipantsFieldsOfParentRow(pjnFile, currentRow)
        : getParticipantsFieldsOfChildrenRow(pjnFile, currentRow, previousParentRow);
      return {
        previousParentRow: parentParticipant,
        acc: [...acc, currentParticipant]
      };
    },
    { acc: [] }
  ).acc;
};

const getParticipantsByPage = (response, client, pjnFile) => pageNumber =>
  getFileParticipantsByPageRequest({ client, response, pageNumber })
    .then(aResponse => getInterveningParticipantsFromResponse(aResponse, pjnFile))
    .catch(err => Promise.reject(err));

const getParticipantsOfOtherPages = (response, client, pjnFile) => {
  const numberOfPagesElement = getResponseElementBySelector(response, PARTICIPANTS_TABLE_PAGE_NUMBER_SELECTOR);
  if (!numberOfPagesElement) {
    console.warn(" No se encontró paginador de participantes. Skipping...");
    return Promise.resolve([]);
  }

  const numberOfPages = Number.parseInt(getInnerHTML(numberOfPagesElement));
  if (Number.isNaN(numberOfPages) || numberOfPages < 2) return Promise.resolve([]);

  return Promise.all(
    arrayOfIndexes(numberOfPages).slice(1).map(getParticipantsByPage(response, client, pjnFile))
  ).then(results => results.flat());
};

export const getInterveningParticipants = (response, client, pjnFile) => {
  const participantsOfFirstPage = getInterveningParticipantsFromResponse(response, pjnFile);
  return getParticipantsOfOtherPages(response, client, pjnFile).then(participantsOfOtherPages => [
    ...participantsOfFirstPage,
    ...participantsOfOtherPages
  ]);
};

const mapInterveningExtraParticipants = (participantType, pjnFile) => participantRow => {
  const fields = getAllMatchedStrings(getInnerHTML(participantRow), EXTRA_PARTICIPANT_FIELDS);
  const [firstField, secondField] = EXTRA_PARTICIPANT_FIELDS_NAMES[participantType];
  const mappedFields = { [firstField]: fields[0], [secondField]: fields[1] };
  return EXTRA_PARTICIPANT_CREATION_FUNCTION[participantType](pjnFile, mappedFields);
};

const getInterveningExtraParticipants = participantType => (response, pjnFile) => {
  const participants = getResponseElementsBySelector(response, getExtraParticipantsSelector(participantType));
  return [...participants].map(mapInterveningExtraParticipants(participantType, pjnFile));
};

export const getInterveningExperts = getInterveningExtraParticipants(EXTRA_PARTICIPANT_TYPE.EXPERTS);
export const getInterveningProsecutors = getInterveningExtraParticipants(EXTRA_PARTICIPANT_TYPE.PROSECUTORS);

const getParticipantsDocumentsOfParentRow = currentRow => {
  const parentParticipant = new PjnParticipant(currentRow);
  return { parentParticipant, currentParticipant: parentParticipant };
};
const getParticipantsDocumentsOfChildrenRow = (currentRow, previousParentRow) => ({
  parentParticipant: previousParentRow,
  currentParticipant: new PjnParticipant({ ...currentRow, parentRow: previousParentRow.id })
});

const mapParticipantsToDB = participants =>
  (participants || []).reduce(
    ({ previousParentRow, acc }, currentRow) => {
      const { parentParticipant, currentParticipant } = currentRow.parentRow
        ? getParticipantsDocumentsOfChildrenRow(currentRow, previousParentRow)
        : getParticipantsDocumentsOfParentRow(currentRow);
      return {
        previousParentRow: parentParticipant,
        acc: [...acc, currentParticipant]
      };
    },
    { acc: [] }
  ).acc;


const getAllFileParticipants = (client, pjnFile) => response =>
  composePromises([
    () => getInterveningParticipants(response, client, pjnFile),
    interveningParticipants => {
      const interveningExperts = getInterveningExperts(response, pjnFile);
      const interveningProsecutors = getInterveningProsecutors(response, pjnFile);
      return {
        ...getFieldIfIsNotAnEmptyArray(interveningParticipants, 'interveningParticipants'),
        ...getFieldIfIsNotAnEmptyArray(interveningExperts, 'interveningExperts'),
        ...getFieldIfIsNotAnEmptyArray(interveningProsecutors, 'interveningProsecutors')
      };
    }
  ])();

export const getFileParticipants = (response, client, pjnFile) =>
  getFileParticipantsRequest({ client, response }).then(getAllFileParticipants(client, pjnFile));

export const getMappedFileParticipants = (response, client, pjnFile) =>
  composePromises([
    () => getFileParticipants(response, client, pjnFile),
    ({ interveningParticipants, ...otherParticipants }) => {
      const mappedParticipants = mapParticipantsToDB(interveningParticipants);
      return { interveningParticipants: mappedParticipants, ...otherParticipants };
    }
  ])();

export const updateFileParticipant = pjnFile => fileParticipant =>
  findOneEntityAndInsertIfNotExists(
    PjnParticipant,
    {
      type: fileParticipant.type,
      name: fileParticipant.name,
      pjnFile: pjnFile.id,
      ...getFieldIfExists(fileParticipant.parentRow, 'parentRow')
    },
    // eslint-disable-next-line no-underscore-dangle
    { ...fileParticipant._doc }
  );

export const updateFileExpert = pjnFile => fileExpert =>
  findOneEntityAndInsertIfNotExists(
    PjnExpert,
    {
      profession: fileExpert.profession,
      name: fileExpert.name,
      pjnFile: pjnFile.id
    },
    fileExpert
  );

export const updateFileProsecutor = pjnFile => fileProsecutor =>
  findOneEntityAndInsertIfNotExists(
    PjnProsecutor,
    {
      prosecution: fileProsecutor.prosecution,
      prosecutor: fileProsecutor.prosecutor,
      pjnFile: pjnFile.id
    },
    fileProsecutor
  );
