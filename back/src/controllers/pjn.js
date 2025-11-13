/* eslint-disable max-lines */
/* eslint-disable id-length */
import { logger } from '#logger';

import { currentDate, isArgentinaHoliday } from '#utils/date/index.js';
import { convertToDotNotation, groupObjByKeys } from '#utils/object/index.js';
import { existsAndNotEmpty, isEmpty } from '#utils/array/index.js';
import { PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL } from '#constants/pjn/files.js';
import {
  PJN_FILE_ARRAY_FIELD_MAPPER,
  PJN_FILE_ARRAY_FIELD_MODEL,
  PJN_FILE_ARRAY_FIELD_NAME
} from '#constants/pjn/pjn.js';
import { mapLegalActionWithCommentsPublic } from '#mappers/pjn/actions.js';
import LeaveNoteError from '#errors/leaveNoteError.js';
import { buildPopulatedQuery, buildQuery } from '#helpers/mongo.js';
import { callEndRequest, catchRequest, endRequest } from '#helpers/request.js';
import { getAllAssignmentsAndLastActionPDF } from '#interactors/pjn/files.js';
import { leaveNoteInPjnFile } from '#interactors/pjn/notes.js';
import { sortParticipants } from '#interactors/pjn/participants.js';
import { sendNotesEmail, sendNotesErrorEmail } from '#mailers/notes.js';
import { mapLegalCase } from '#mappers/legalCases.js';
import { mapPjnParticipants } from '#mappers/pjn/participants.js';
import LegalCase from '#models/cases.js';
import { PjnParticipant } from '#models/pjn/pjnParticipant.js';
import { composePromises, parallelTasksWithLimit } from '#utils/promises.js';
import { stringMatchesRegex } from '#utils/regex.js';
import { validateEntity } from '#validations/entities.js';
import {
  getCreateEvidenceValidations,
  getDeleteEvidenceValidations,
  getLegalActionUpdateValidations,
  getListFieldUpdatingValidations,
  getListFieldValidations
} from '#validations/pjn.js';
import { PjnEvidence } from '#models/pjn/pjnEvidence/pjnEvidence.js';
import { getEvidenceUpdateValidations } from '#validations/legalCases.js';
import { findEntityByIdAndUpdate } from '#utils/entity.js';
import { PjnAction } from '#models/pjn/pjnAction.js';
import {
  NOTE_ALREADY_LEFT,
  NOTE_ERROR_INVALIDAD_DATE,
  NOTE_ERROR_IN_LETTER_STATUS,
  NOTE_LEFT_SUCCESSFULLY
} from '#regex/pjn/notes.js';
import { executeActionForEachWorkspace } from '#interactors/workspaces.js';
import Workspace from '#models/workspaces.js';
import { executeActionForEachLawyerOfWorkspace } from '#interactors/lawyers.js';
import { notesThatNeedToBeNotified } from '#interactors/pjn/notifications.js';
import { updateActionWithComments } from '#interactors/pjn/actions.js';
import { convertParts } from '#mappers/pjn/evidences.js';
import { filterDuplicatedActions } from '#mappers/pjn/actions.js';

export const getExternalListFieldByFileId = (
  { query: { listFieldType, ...otherQueryFields }, params: { id }, user },
  res
) =>
  composePromises([
    () => LegalCase.findById(id), // Obtener el expediente para saber si es público
    legalCase => {
      // Convertir a objeto plano para acceder a las propiedades
      const typeFields = legalCase.caseType.typeFields.toObject ? 
        legalCase.caseType.typeFields.toObject() : 
        legalCase.caseType.typeFields._doc;
      
      const isPublic = typeFields.isPublicSearch === true;
      
      return buildQuery({
        Model: PJN_FILE_ARRAY_FIELD_MODEL[listFieldType],
        query: otherQueryFields,
        initialFilter: { pjnFile: id },
        initialSort: {}
      }).then(records => ({ 
        records, 
        isPublic
      }));
    },
    ({ records, isPublic }) => {
      // Usar función específica para expedientes públicos si es necesario
      const mapper = (listFieldType === PJN_FILE_ARRAY_FIELD_NAME.ACTIONS && isPublic) 
        ? mapLegalActionWithCommentsPublic
        : PJN_FILE_ARRAY_FIELD_MAPPER[listFieldType];
      
      return Promise.all(records.map(record => mapper(record, user)));
    },
    mappedRecords => {
      console.log(`Mapped records for ${listFieldType}:`, mappedRecords.length);
      return endRequest({
        response: filterDuplicatedActions(mappedRecords, listFieldType),
        code: 200,
        res
      });
    }
  ])();

const getParticipants = ({ query, params: { id }, user }, res) =>
  composePromises([
    () => buildQuery({ Model: PjnParticipant, query, initialFilter: { pjnFile: id }, initialSort: {} }),
    participants => sortParticipants(participants),
    sortedParticipants =>
      endRequest({
        response: sortedParticipants.map(mapPjnParticipants(user.workspace)),
        code: 200,
        res
      })
  ])();

export const getInvolvedFiles = (
  { params: { id }, query: { listFieldType, ...otherQueryFields }, user },
  res
) =>
  composePromises([
    () =>
      buildPopulatedQuery(
        LegalCase,
        otherQueryFields,
        {},
        {},
        null,
        listFieldType,
        'caseType.typeFields.involvedFiles',
        id
      ),
    legalCase =>
      getAllAssignmentsAndLastActionPDF(
        { importedCases: [] },
        user
      )(legalCase?.caseType?.typeFields?.involvedFiles || []).then(involvedFiles => ({
        involvedFiles,
        legalCase
      })),
    ({ involvedFiles, legalCase }) =>
      endRequest({
        response: involvedFiles.map(mapLegalCase({ credentials: legalCase.credentials.map(c => c.id) })),
        code: 200,
        res
      })
  ])();

export const getEvidences = (
  { query: { listFieldType, ...otherQueryFields }, params: { id }, user: { workspace } },
  res
) =>
  composePromises([
    () =>
      buildQuery({
        Model: PjnEvidence,
        query: convertParts(otherQueryFields),
        initialFilter: { pjnFile: id, workspace },
        initialSort: {}
      }).populate([
        {
          path: 'part',
          select: 'name type'
        },
        {
          path: 'evidenceType.typeFields.witnessesData.part',
          select: 'name type'
        }
      ]),
    records => Promise.all(records.map(PJN_FILE_ARRAY_FIELD_MAPPER[listFieldType])),
    mappedRecords =>
      endRequest({
        response: mappedRecords,
        code: 200,
        res
      })
  ])();

export const PJN_GET_LIST_FIELD_CONTROLLER = {
  [PJN_FILE_ARRAY_FIELD_NAME.ACTIONS]: getExternalListFieldByFileId,
  [PJN_FILE_ARRAY_FIELD_NAME.PARTICIPANTS]: getParticipants,
  [PJN_FILE_ARRAY_FIELD_NAME.PROSECUTORS]: getExternalListFieldByFileId,
  [PJN_FILE_ARRAY_FIELD_NAME.EXPERTS]: getExternalListFieldByFileId,
  [PJN_FILE_ARRAY_FIELD_NAME.EVIDENCES]: getEvidences,
  [PJN_FILE_ARRAY_FIELD_NAME.INVOLVED_FILES]: getInvolvedFiles,
  [PJN_FILE_ARRAY_FIELD_NAME.NOTES]: getExternalListFieldByFileId
};

export const getListFieldByFileId = (req, res) =>
  composePromises([
    () => validateEntity(null, getListFieldValidations(req.params.id, req.user, req.query?.listFieldType)),
    () => PJN_GET_LIST_FIELD_CONTROLLER[req.query.listFieldType](req, res)
  ])().catch(err =>
    catchRequest({
      err,
      message: `error getting ${req.query?.listFieldType}`,
      internalCode: '1049',
      res
    })
  );

const updateEmail = (workspace, id, email, listFieldType) =>
  composePromises([
    () =>
      PJN_FILE_ARRAY_FIELD_MODEL[listFieldType].findOneAndUpdate(
        { _id: id, 'emails.workspace': workspace },
        { $set: { 'emails.$.email': email } }
      ),
    record =>
      record ||
      PJN_FILE_ARRAY_FIELD_MODEL[listFieldType].findByIdAndUpdate(id, {
        $push: { emails: { email, workspace } }
      })
  ])();

const updateContact = (workspace, id, contact, listFieldType) =>
  composePromises([
    () =>
      PJN_FILE_ARRAY_FIELD_MODEL[listFieldType].findOneAndUpdate(
        { _id: id, 'contacts.workspace': workspace },
        { $set: { 'contacts.$.contact': contact } }
      ),
    record =>
      record ||
      PJN_FILE_ARRAY_FIELD_MODEL[listFieldType].findByIdAndUpdate(id, {
        $push: { contacts: { contact, workspace } }
      })
  ])();

const updateExternalListFieldById = (workspace, id, body, listFieldType) => {
  const dottedBody = convertToDotNotation(body);
  return PJN_FILE_ARRAY_FIELD_MODEL[listFieldType].findByIdAndUpdate(id, dottedBody, {
    runValidators: true,
    strict: false
  });
};

const updateWithEmailAndContact = (
  workspace,
  id,
  { emails: email, contacts: contact, ...restBody },
  listFieldType
) =>
  composePromises([
    () =>
      PJN_FILE_ARRAY_FIELD_MODEL[listFieldType].findByIdAndUpdate(id, convertToDotNotation(restBody), {
        runValidators: true,
        strict: false
      }),
    () => updateEmail(workspace, id, email, listFieldType),
    () => updateContact(workspace, id, contact, listFieldType)
  ])();

export const PJN_UPDATE_LIST_FIELD_CONTROLLER = {
  [PJN_FILE_ARRAY_FIELD_NAME.PARTICIPANTS]: updateWithEmailAndContact,
  [PJN_FILE_ARRAY_FIELD_NAME.EXPERTS]: updateWithEmailAndContact
};

export const updateListFieldById = (
  { params: { legalCaseId, id }, body: { listFieldType, ...otherBodyFields }, user },
  res
) =>
  composePromises([
    () => PJN_FILE_ARRAY_FIELD_MODEL[listFieldType].findById(id),
    listField =>
      validateEntity(listField, [
        ...getListFieldValidations(legalCaseId, user, listFieldType),
        ...getListFieldUpdatingValidations(otherBodyFields, listFieldType, id)
      ]),
    () => {
      const updateMethod = PJN_UPDATE_LIST_FIELD_CONTROLLER[listFieldType] || updateExternalListFieldById;
      return updateMethod(user.workspace, id, otherBodyFields, listFieldType);
    },
    () =>
      endRequest({
        response: {
          message: `${listFieldType} updated successfully`
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      message: `error updating ${listFieldType}`,
      internalCode: '1049',
      res
    })
  );

const pjnFileMatchesRegex = (results, regex) =>
  results?.some(({ message }) => stringMatchesRegex(message, regex)) ? [results[0]?.pjnFile] : [];

const getLeaveNoteEmailsFields = results =>
  Object.entries(results).reduce(
    (acc, [, fileResults]) => {
      const noteLeftSuccessfullyCases = [
        ...pjnFileMatchesRegex(fileResults, NOTE_LEFT_SUCCESSFULLY),
        ...pjnFileMatchesRegex(fileResults, NOTE_ALREADY_LEFT),
        ...acc.noteLeftSuccessfullyCases
      ];
      const inLetterCases = [
        ...pjnFileMatchesRegex(fileResults, NOTE_ERROR_IN_LETTER_STATUS),
        ...acc.inLetterCases
      ];
      const invalidDateCases = [
        ...pjnFileMatchesRegex(fileResults, NOTE_ERROR_INVALIDAD_DATE),
        ...acc.invalidDateCases
      ];
      const failedCases = [...pjnFileMatchesRegex(fileResults, /failed/), ...acc.failedCases];
      const hasToBeSentNotesEmail =
        existsAndNotEmpty(noteLeftSuccessfullyCases) || existsAndNotEmpty(inLetterCases);
      const hasToBeSentNotesErrorEmail =
        existsAndNotEmpty(invalidDateCases) || existsAndNotEmpty(failedCases);
      return {
        noteLeftSuccessfullyCases,
        inLetterCases,
        invalidDateCases,
        failedCases,
        hasToBeSentNotesEmail,
        hasToBeSentNotesErrorEmail
      };
    },
    {
      noteLeftSuccessfullyCases: [],
      inLetterCases: [],
      invalidDateCases: [],
      hasToBeSentNotesEmail: false,
      hasToBeSentNotesErrorEmail: false,
      failedCases: []
    }
  );

const sendLeaveNoteEmails = (workspace, results, isRetry) => {
  const {
    noteLeftSuccessfullyCases,
    inLetterCases,
    invalidDateCases,
    failedCases,
    hasToBeSentNotesEmail,
    hasToBeSentNotesErrorEmail
  } = getLeaveNoteEmailsFields(results);
  return executeActionForEachLawyerOfWorkspace(workspace, lawyer => {
    const successfulNotes = notesThatNeedToBeNotified(lawyer, noteLeftSuccessfullyCases);
    const inLetterNotes = notesThatNeedToBeNotified(lawyer, inLetterCases);
    const failedNotes = notesThatNeedToBeNotified(lawyer, [...invalidDateCases, ...failedCases]);

    return Promise.allSettled([
      hasToBeSentNotesEmail &&
        (!isEmpty(successfulNotes) || !isEmpty(inLetterNotes)) &&
        sendNotesEmail(lawyer, successfulNotes, inLetterNotes),
      hasToBeSentNotesErrorEmail && !isEmpty(failedNotes) && sendNotesErrorEmail(lawyer, failedNotes, isRetry)
    ]);
  })();
};

const sendLeaveNoteErrorEmailAndReturnError = (workspace, error, isRetry) => {
  composePromises([
    () => LegalCase.find({ _id: { $in: workspace.leaveNoteCases } }),
    legalCases =>
      executeActionForEachLawyerOfWorkspace(workspace, lawyer =>
        sendNotesErrorEmail(lawyer, notesThatNeedToBeNotified(lawyer, legalCases), isRetry)
      ),
    () => Promise.reject(new LeaveNoteError(error))
  ])().catch(err => logger.error(err) || Promise.reject(new LeaveNoteError(err)));
};

const leaveNoteInChunks =
  (workspace, isRetry = false) =>
  legalCases =>
    existsAndNotEmpty(legalCases) &&
    parallelTasksWithLimit(
      legalCases.map(leaveNoteInPjnFile(workspace, isRetry)),
      PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL
    );

const pjnLeaveNoteAction = workspace =>
  !isArgentinaHoliday(currentDate()) &&
  composePromises([
    () => LegalCase.find({ _id: { $in: workspace.leaveNoteCases } }),
    leaveNoteInChunks(workspace),
    results => results && sendLeaveNoteEmails(workspace, groupObjByKeys(results.flat(), ['pjnFile', '_id']))
  ])().catch(error => sendLeaveNoteErrorEmailAndReturnError(workspace, error));

const pjnRetryLeaveNoteAction = workspace =>
  !isArgentinaHoliday(currentDate()) &&
  composePromises([
    () => LegalCase.find({ _id: { $in: workspace.leaveNoteCasesToRetry.map(({ pjnFile }) => pjnFile) } }),
    legalCases =>
      Workspace.findByIdAndUpdate(workspace.id, { leaveNoteCasesToRetry: [] }).then(() => legalCases),
    leaveNoteInChunks(workspace, true),
    results =>
      results && sendLeaveNoteEmails(workspace, groupObjByKeys(results.flat(), ['pjnFile', '_id']), true)
  ])().catch(error => sendLeaveNoteErrorEmailAndReturnError(workspace, error, true));

export const pjnRetryLeaveNote = executeActionForEachWorkspace(pjnRetryLeaveNoteAction);

export const pjnLeaveNote = executeActionForEachWorkspace(pjnLeaveNoteAction);

export const executeLeaveNoteCron = (req, res) =>
  composePromises([
    pjnLeaveNote,
    callEndRequest({
      response: {
        message: 'Leave note cron executed successfully'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error executing leave note cron',
      internalCode: '1123'
    })
  );

export const createPjnEvidence = ({ params: { id }, body, user }, res) =>
  composePromises([
    () => LegalCase.findById(id),
    legalCase => validateEntity(legalCase, getCreateEvidenceValidations(id, user, body)),
    validatedLegalCase =>
      new PjnEvidence({ ...body, pjnFile: validatedLegalCase.id, workspace: user.workspace }).save(),
    pjnEvidence =>
      endRequest({
        response: {
          message: 'PJN evidence created successfully',
          id: pjnEvidence?.id
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error creating PJN evidence',
      internalCode: '1138'
    })
  );

export const updatePjnEvidence = ({ params: { id, legalCaseId }, body, user }, res) =>
  composePromises([
    () => PjnEvidence.findById(id),
    pjnEvidence => validateEntity(pjnEvidence, getEvidenceUpdateValidations(id, body, legalCaseId, user)),
    validatedEvidence => findEntityByIdAndUpdate(validatedEvidence, body, PjnEvidence),
    callEndRequest({
      response: {
        message: 'Evidence updated successfully'
      },
      code: 201,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error updating evidence',
      internalCode: '1036'
    })
  );

export const deletePjnEvidence = ({ params: { id, legalCaseId }, user }, res) =>
  composePromises([
    () => PjnEvidence.findById(id),
    pjnEvidence => validateEntity(pjnEvidence, getDeleteEvidenceValidations(legalCaseId, user, id)),
    () => PjnEvidence.findByIdAndDelete(id),
    callEndRequest({
      response: {
        message: 'PJN evidence deleted successfully'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error deleting PJN evidence',
      internalCode: '1140'
    })
  );

export const updateAction = ({ params: { id }, body, user }, res) =>
  composePromises([
    () => PjnAction.findById(id),
    pjnAction => validateEntity(pjnAction, getLegalActionUpdateValidations(id, body, pjnAction, user)),
    () => updateActionWithComments(body, id, user),
    callEndRequest({
      response: {
        message: 'PJN action updated successfully'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error updating PJN action',
      internalCode: '1139'
    })
  );
