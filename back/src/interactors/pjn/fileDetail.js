import { logger } from '#logger';

import { getAllPJNFileNotes } from './fileNotes.js';
import { getAllOrderedFileActions } from './actions.js';
import { requestStartsByGettingPjnFilePage } from './files.js';
import { getMappedFileParticipants } from './participants.js';
import { getVinculatedFiles } from './vinculatedFiles.js';
import { getLoggedPublicPjnPageThen } from './publicFiles.js';
import { requestStartsByGettingFavoritePjnFilePage } from './favoriteFiles.js';

import { uploadPDFToS3 } from '#controllers/files.js';
import { deleteFromS3, getBucketUrl } from '#services/s3.js';
import { currentDate } from '#utils/date/index.js';
import { convertToDotNotation } from '#utils/object/index.js';
import { PjnAction } from '#models/pjn/pjnAction.js';
import { PjnParticipant } from '#models/pjn/pjnParticipant.js';
import { PjnExpert } from '#models/pjn/pjnExpert.js';
import { PjnProsecutor } from '#models/pjn/pjnProsecutors.js';
import { PjnNote } from '#models/pjn/pjnNotes.js';
import LegalCase, {
  favoriteCredential,
  nonPublicCredential,
  publicCredential,
  setPJNFileBoolean
} from '#models/cases.js';
import { composePromises, parallelSettledTasksWithLimit } from '#utils/promises.js';
import { isEmpty, tail } from '#utils/array/index.js';
import { PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL, PJN_PUSHER_IMPORT_EVENTS } from '#constants/pjn/files.js';
import { IMPORT_STATES } from '#constants/cases.js';
import { markAsFavoriteRequest } from '#scrapers/pjn/pjn.js';
import { startsWith } from '#utils/string/index.js';
import { PJN_ACTION_PDF_URL } from '#constants/pjn/actions.js';
import { isObjectId } from '#utils/mongoose.js';
import { triggerWorkspacePusherEvent } from '#services/pusher.js';
import { withTransaction } from '#helpers/mongo.js';
import { addCaseToWorkspace } from '#interactors/workspaces.js';

const createActionPdfFileName = action => `${action.id}-${currentDate().getTime()}.pdf`;

const extractActionPdfFileName = pdfUrl => pdfUrl.split('/').pop();

export const uploadActionPdfToS3 = (action, client) => {
  const pjnPdf = action.pdfUrl;
  const fileName = createActionPdfFileName(action);
  const s3PdfUrl = `${getBucketUrl()}/${fileName}`;
  action.pdfUrl = s3PdfUrl;
  return action.save().then(() => uploadPDFToS3({ fileUrl: pjnPdf, fileName, client }));
};

export const deleteActionPdfFromS3 = pdfUrl => {
  const fileName = extractActionPdfFileName(pdfUrl);
  return deleteFromS3(fileName);
};

const uploadLastActionPdf = client => actions => {
  const lastActionWithPdf = actions.find(anAction => !!anAction.pdfUrl);
  if (lastActionWithPdf) {
    return uploadActionPdfToS3(lastActionWithPdf, client);
  }
  return Promise.resolve();
};

const updateLegalCase =
  (client, pjnFile) =>
  ({
    caseType: {
      typeFields: {
        actions,
        interveningParticipants,
        interveningExperts,
        interveningProsecutors,
        involvedFiles,
        ...otherTypeFields
      }
    },
    ...otherFields
  }) => {
    const dottedFields = convertToDotNotation({
      caseType: {
        typeFields: {
          ...otherTypeFields,
          involvedFiles: involvedFiles.filter(isObjectId),
          lastActionsUpdateDate: currentDate()
        }
      },
      ...otherFields
    });

    return composePromises([
      () => PjnAction.insertMany(actions).then(uploadLastActionPdf(client)),
      () => PjnParticipant.insertMany(interveningParticipants),
      () => PjnExpert.insertMany(interveningExperts),
      () => PjnProsecutor.insertMany(interveningProsecutors),
      () =>
        LegalCase.findByIdAndUpdate(
          pjnFile.id,
          { $set: dottedFields },
          { runValidators: true, strict: false }
        )
    ])();
  };

export const mapFileDetail = (client, pjnFile) => response => {
  if (!response || !response.data) {
    console.log({ response });
    throw new Error('❌ Respuesta inválida en mapFileDetail. No se puede continuar.');
  }
  composePromises([
    () => getAllOrderedFileActions({ client, response, pjnFile }),
    ({ actualResponse, actions }) => {
      logger.info(`Actions found: ${actions.length}`);
      return getVinculatedFiles(actualResponse, client).then(involvedFiles => [
        actualResponse,
        actions,
        involvedFiles
      ]);
    },
    ([actualResponse, actions, involvedFiles]) =>
      logger.info(`involvedFiles found: ${involvedFiles.length}`) ||
      getMappedFileParticipants(actualResponse, client, pjnFile).then(participants => [
        actions,
        involvedFiles,
        participants
      ]),
    ([actions, involvedFiles, participants]) =>
      logger.info(`participants found: ${participants.length}`) || {
        caseType: {
          typeFields: {
            actions,
            involvedFiles,
            ...participants
          }
        },
        isImported: true
      }
  ])();
};
const getPJNFile = (response, client, pjnFile) =>
  composePromises([() => mapFileDetail(client, pjnFile)(response), updateLegalCase(client, pjnFile)])();

const importActionsPDFs = (pjnFile, client) =>
  composePromises([
    () => PjnAction.find({ pjnFile: pjnFile.id, pdfUrl: { $exists: true } }),
    actions =>
      !isEmpty(tail(actions)) &&
      parallelSettledTasksWithLimit(
        tail(actions).map(
          action => () => startsWith(action.pdfUrl, PJN_ACTION_PDF_URL) && uploadActionPdfToS3(action, client)
        ),
        PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL,
        `importActionsPDFs for file: ${pjnFile.id}`
      ),
    () => setPJNFileBoolean(pjnFile, 'actionsImported')
  ])();

const importPJNNotes = (pjnFile, client, response) =>
  composePromises([
    () => getAllPJNFileNotes(client, pjnFile)(response),
    notes => PjnNote.insertMany(notes),
    () => setPJNFileBoolean(pjnFile, 'notesImported')
  ])();

const getPJNFileDetail = (pjnFile, client) => response =>
  composePromises([
    () => LegalCase.findById(pjnFile.id),
    file => Promise.resolve(!file.isImported && getPJNFile(response, client, file)).then(() => file),
    file =>
      Promise.all([
        !file.caseType.typeFields.actionsImported && importActionsPDFs(file, client),
        !file.caseType.typeFields.notesImported && importPJNNotes(file, client, response)
      ])
  ])();

const importPrivatePJNFile = (pjnFile, user, credential) =>
  requestStartsByGettingPjnFilePage(client => [getPJNFileDetail(pjnFile, client)])(pjnFile, user, credential);

// TODO: Add credential to file as a favorite credential
const importFavoritePJNFile = (pjnFile, user, credential) =>
  requestStartsByGettingFavoritePjnFilePage(client => [getPJNFileDetail(pjnFile, client)])(
    pjnFile,
    user,
    credential
  );

// TODO: Add credential to file as a public credential
const importPublicPJNFile = (pjnFile, user, credential) =>
  getLoggedPublicPjnPageThen(client => [
    response =>
      markAsFavoriteRequest({ response, client, pjnFile, credentialId: credential.id }).then(() =>
        Promise.resolve(response)
      ),
    getPJNFileDetail(pjnFile, client)
  ])(credential.id, pjnFile, user);

const importPublicOrFavoritePJNFile = (pjnFile, user, appliedCredentials) => {
  const credential = favoriteCredential(appliedCredentials);
  return credential
    ? importFavoritePJNFile(pjnFile, user, credential)
    : importPublicPJNFile(pjnFile, user, publicCredential(appliedCredentials));
};

export const importPJNFile = (pjnFile, user, appliedCredentials) => {
  const credential = nonPublicCredential(appliedCredentials);
  return credential
    ? importPrivatePJNFile(pjnFile, user, credential)
    : importPublicOrFavoritePJNFile(pjnFile, user, appliedCredentials);
};

export const scheduleImportPJNFile = (pjnFileId, user) =>
  composePromises([
    () =>
      triggerWorkspacePusherEvent({ id: user.workspace }, PJN_PUSHER_IMPORT_EVENTS.SCHEDULED, {
        pjnFile: pjnFileId
      }),
    () => withTransaction(session => addCaseToWorkspace(pjnFileId, user, session)),
    () =>
      LegalCase.findByIdAndUpdate(pjnFileId, {
        $set: { importState: IMPORT_STATES.SCHEDULED, importedBy: user.id }
      })
  ])();
