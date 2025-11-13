/* eslint-disable id-length, max-lines */
import { arrayOfIndexes } from '@Zerf-dev/utils';
import { load as cheerioLoad } from 'cheerio';

import { logger } from '#logger';

import {
  importFavoritePublicPJNFiles,
  requestStartsByGettingFavoritePjnFilePage,
  updateFavoritePJNFiles
} from './favoriteFiles.js';
import { importFileJob } from './fileImport.js';

import { executeActionForEachLawyer } from '#interactors/lawyers.js';
import { arrayIfCondition, isEmpty, valueOrEmptyArray } from '#utils/array/index.js';
import { getInnerHTML, getResponseElementBySelector, getResponseElementsByTagName } from '#utils/scraping.js';
import { convertToDotNotation } from '#utils/object/index.js';
import { PjnAction } from '#models/pjn/pjnAction.js';
import LegalCase, { isCompletelyImportedPJNFile } from '#models/cases.js';
import {
  getPjnFavoriteFilesRequestData,
  getPjnFilesRequestData,
  mapFileToPjnId,
  mapToLegalCases
} from '#mappers/pjn/files.js';
import {
  JURISDICTION_VALUES,
  PJN_FAVORITE_FILES_PAGE,
  PJN_FAVOURITE_FIRST_REQUEST_NOT_DATA_TABLE_VALUES,
  PJN_FILES_PAGE,
  PJN_FIRST_REQUEST_NOT_DATA_TABLE_VALUES,
  PJN_FOLLOWING_REQUESTS_NOT_DATA_TABLE_VALUES,
  PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL,
  PJN_LIMIT_OF_PROMISE_RETRIES,
  PJN_REMOVE_LAST_ELEMENT_OF_TABLE_VALUES
} from '#constants/pjn/files.js';
import { postWithSession } from '#utils/request.js';
import {
  composePromises,
  retryPromiseNTimes,
  delay,
  parallelSettledTasksWithLimit,
  parallelTasksWithLimit
} from '#utils/promises.js';
import PjnFilesImportError from '#errors/pjnFilesImportError.js';
import PjnFilesUpdateError from '#errors/pjnFilesUpdateError.js';
import { FILES_TABLE_ID_SELECTOR, FILES_TABLE_PAGE_NUMBER_SELECTOR } from '#selectors/pjn/files.js';
import { filterPJNFilesRequest, getPjnFileRequest, getPjnFilesFirstPageRequest } from '#scrapers/pjn/pjn.js';
import { currentDate, isTodayOrYesterday, itsTuesdayOrFriday } from '#utils/date/index.js';
import {
  createGroupAggregation,
  createProjectAggregation,
  createUnwindAggregation,
  findOneEntityAndUpdate
} from '#utils/mongoose.js';
import PjnFilesOtherTablesUpdateError from '#errors/pjnFilesOtherTablesUpdateError.js';
import { getViewState, requestWithLogin } from '#interactors/pjn/pjn.js';
import {
  getAllOrderedFileActions,
  getNewOrderedFileActions,
  lastActionFromPjnFile,
  // sendNewActionsEmail,
  updateFileAction,
  updateMissingActionsPDFs,
  upsertFileActions
} from '#interactors/pjn/actions.js';
import {
  getMappedFileParticipants,
  updateFileExpert,
  updateFileParticipant,
  updateFileProsecutor
} from '#interactors/pjn/participants.js';
import { getVinculatedFiles } from '#interactors/pjn/vinculatedFiles.js';
import { sendNotifications, updateNotifications } from '#interactors/pjn/notifications.js';
import { getNewFileNotes, updateFileNote } from '#interactors/pjn/fileNotes.js';
import { ENTITIES_WITH_PDF } from '#constants/files.js';
import { getPdfLocalUrl } from '#utils/pdf.js';
import Credential from '#models/systemCredential.js';
import User from '#models/users.js';
import { findEntityByIdAndUpdate } from '#utils/entity.js';
import { logErrorAndReject } from '#helpers/errors.js';
import Workspace, { filterCredentials } from '#models/workspaces.js';
import { withTransactionAndResult } from '#helpers/mongo.js';
import WorkspaceNotFoundError from '#errors/workspaceNotFoundError.js';
import Assignment from '#models/assignment.js';
import { validateEntity } from '#validations/entities.js';
import { getAssignOrLeaveNoteFileValidations } from '#validations/legalCases.js';
import { PjnNotification } from '#models/pjn/notifications/notification.js';
import { SECONDS } from '#constants/time.js';
import { MAX_CASES_IMPORT_PER_MINUTE } from '#constants/cases.js';
import DeletedLegalCase from '#models/deletedLegalCases.js';

const getFirstSliceOfCases = (searchingFavorites = false) =>
  searchingFavorites
    ? PJN_FAVOURITE_FIRST_REQUEST_NOT_DATA_TABLE_VALUES
    : PJN_FIRST_REQUEST_NOT_DATA_TABLE_VALUES;

const getMappedCases = (cases, credentialId, firstRequest = false, searchingFavorites = false) =>
  cases
    .slice(
      firstRequest ? getFirstSliceOfCases(searchingFavorites) : PJN_FOLLOWING_REQUESTS_NOT_DATA_TABLE_VALUES,
      searchingFavorites && firstRequest ? PJN_REMOVE_LAST_ELEMENT_OF_TABLE_VALUES : cases.length
    )
    .filter(aCase => {
      const fields = [...getInnerHTML(aCase).matchAll(/<td class="column">(.*)<\/td>/g)].map(
        match => match[1]
      );
      return fields.length > 0;
    })
    .map(mapToLegalCases);

const mapCases = credentialId => response => {
  const cases = getResponseElementsByTagName(response, 'tr');

  return getMappedCases(cases, credentialId);
};

const getMappedCasesOfThePage =
  ({ viewState, firstPartOfTableId, secondPartOfTableId, credentialId, client, searchingFavorites }) =>
  pageNumber =>
  async () => {
    const tableId = `${firstPartOfTableId}:${pageNumber}:${secondPartOfTableId}`;
    await delay(2 * SECONDS);
    return postWithSession({
      url: searchingFavorites ? PJN_FAVORITE_FILES_PAGE : PJN_FILES_PAGE,
      data: searchingFavorites
        ? getPjnFavoriteFilesRequestData({ viewState, tableId })
        : getPjnFilesRequestData({ viewState, tableId }),
      client
    })
      .then(mapCases(credentialId))
      .catch(e => console.log('error mapCases', e));
  };

const getAllPjnCasesUnlessFirstPage = ({
  viewState,
  firstPartOfTableId,
  secondPartOfTableId,
  numberOfPages,
  credentialId,
  client,
  searchingFavorites
}) =>
  parallelTasksWithLimit(
    arrayOfIndexes(numberOfPages).slice(1).map(
      getMappedCasesOfThePage({
        viewState,
        firstPartOfTableId,
        secondPartOfTableId,
        credentialId,
        client,
        searchingFavorites
      })
    ),
    PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL
  );

const getPjnFilesFirstPageInfo = (
  response,
  credentialId,
  tableIdSelector,
  tablePageNumberSelector,
  searchingFavorites
) => {
  const data = cheerioLoad(response.data);
  const cases = getResponseElementsByTagName(response, 'tr', data);
  const viewState = getViewState(response, data);
  const mappedCases = getMappedCases(cases, credentialId, true, searchingFavorites);
  const tableId = getResponseElementBySelector(response, tableIdSelector, data)?.attribs?.id;
  const [firstPartOfTableId, secondPartOfTableId] = tableId?.split(':0:') || [];
  let numberOfPages = null;
  if (searchingFavorites) {
    console.log('paso');
    numberOfPages = parseInt(
      getInnerHTML(getResponseElementBySelector(response, tablePageNumberSelector, data))
    );
  } else {
    // TODO: crear constante
    // const numberOfPagesSelector =
    //   'div[id^="tablaConsultaLista:tablaConsultaForm:j_idt313:j_idt314"] > strong';
    const numberOfPagesSelector =
      'div[id^="tablaConsultaLista:tablaConsultaForm:j_idt320:j_idt321"] > strong';
    const str = getInnerHTML(getResponseElementBySelector(response, numberOfPagesSelector, data));
    const regex = /(\d+)/;
    const match = str?.match(regex);
    if (match && match[1]) {
      numberOfPages = parseInt(Math.ceil(match[1] / 15));
    } else {
      // Maneja el caso en que no se encuentra un número
      console.error('No se pudo obtener el número de páginas', { str, selector: numberOfPagesSelector });
      numberOfPages = 1; // Asumimos al menos 1 página si no podemos determinar
    }
    // numberOfPages = parseInt(Math.ceil(match[1] / 15));
  }

  return {
    viewState,
    mappedCases,
    firstPartOfTableId,
    secondPartOfTableId,
    numberOfPages,
    tableNotFound: !tableId
  };
};

const hasOneOrNoPages = numberOfPages => numberOfPages === 1 || isNaN(numberOfPages);

export const getAllPjnCases =
  ({
    credentialId,
    client,
    tableIdSelector = FILES_TABLE_ID_SELECTOR,
    tablePageNumberSelector = FILES_TABLE_PAGE_NUMBER_SELECTOR,
    searchingFavorites = false
  }) =>
  async response => {
  const { viewState, mappedCases, firstPartOfTableId, secondPartOfTableId, numberOfPages, tableNotFound } = 
    getPjnFilesFirstPageInfo(response, credentialId, tableIdSelector, tablePageNumberSelector, searchingFavorites);
    console.log('viewState', viewState);
    console.log('mappedCases', mappedCases);
    console.log('firstPartOfTableId', firstPartOfTableId);
    console.log('secondPartOfTableId', secondPartOfTableId);
    console.log('numberOfPages', numberOfPages);
    console.log('tableNotFound', tableNotFound);

  // Validación mejorada de datos críticos
  if (!viewState) {
    console.error('getAllPjnCases: viewState is undefined - posible problema con el servicio de scraping');
    // En lugar de fallar, retornar array vacío para evitar crash
    return [];
  }
  
  if (!Array.isArray(mappedCases)) {
    console.error('getAllPjnCases: mappedCases is not an array');
    throw new PjnFilesImportError('No se pudieron mapear los casos correctamente');
  }
  
  if (tableNotFound || !firstPartOfTableId || !secondPartOfTableId) {
    console.warn('getAllPjnCases: Table not found or incomplete table ID', {
      tableNotFound,
      firstPartOfTableId,
      secondPartOfTableId
    });
    // Si no hay tabla, devolvemos solo los casos de la primera página
    return mappedCases;
  }

    await delay(500);

    return hasOneOrNoPages(numberOfPages) || tableNotFound
      ? mappedCases
      : getAllPjnCasesUnlessFirstPage({
          viewState,
          firstPartOfTableId,
          secondPartOfTableId,
          numberOfPages,
          credentialId,
          client,
          searchingFavorites
        }).then(cases => [...mappedCases, ...cases.flat()]);
  };

const upsertFile = aCase =>
  findOneEntityAndUpdate(
    LegalCase,
    {
      'caseType.typeFields.number': aCase.caseType.typeFields.number,
      'caseType.typeFields.jurisdiction': aCase.caseType.typeFields.jurisdiction
    },
    convertToDotNotation(aCase)
  );

export const associateCredentialToFile = (
  legalCase,
  credential,
  isPublic = false,
  isMarkedAsFavorite = false
) =>
  LegalCase.findOneAndUpdate(
    { _id: legalCase.id, 'credentials.id': { $ne: credential.id } },
    {
      $push: {
        credentials: {
          id: credential.id,
          fullName: credential.fullName,
          username: credential?.credentialType?.typeFields?.username,
          isPublic,
          isMarkedAsFavorite
        }
      }
    }
  );

const addFileAndAssociateToCredential = credential => aCase =>
  composePromises([() => upsertFile(aCase), caseInDB => associateCredentialToFile(caseInDB, credential)])();

const importRelatedPJNFiles = ({ response, client, credentialId, credential }) =>
  composePromises([
    () => getPjnFilesFirstPageRequest({ response, client }),
    getAllPjnCases({ credentialId, client }),
    cases => Promise.all(cases.map(addFileAndAssociateToCredential(credential)))
  ])().catch(error => Promise.reject(new PjnFilesImportError(`Error importing PJN Files: ${error}`)));

export const importPJNFiles = requestWithLogin(({ response, client, user, credentialId, credential }) =>
  composePromises([
    () => importRelatedPJNFiles({ response, client, credentialId, credential }),
    () =>
      importFavoritePublicPJNFiles({
        response,
        client,
        user,
        timeStamp: currentDate(),
        credentialId,
        credential
      })
  ])()
);

export const getPJNFilePageId = pjnFile => {
  const { typeFields } = pjnFile.caseType;
  return {
    number: typeFields.number.split('/')[0],
    year: typeFields.number.split('/')[1],
    jurisdiction: JURISDICTION_VALUES[typeFields.jurisdiction]
  };
};

export const mapFileOtherTables = (client, pjnFile, user) => response =>
  Promise.all([
    getMappedFileParticipants(response, client, pjnFile),
    getVinculatedFiles(response, client, user)
  ]).then(([participants, involvedFiles]) => ({
    caseType: {
      typeFields: { involvedFiles, ...participants }
    }
  }));

export const requestStartsByGettingPjnFilePage = nextSteps => (pjnFile, user, credential) =>
  retryPromiseNTimes(
    requestWithLogin(({ response: loginResponse, client }) =>
      composePromises([
        () => getPjnFilesFirstPageRequest({ response: loginResponse, client }),
        firstPageResponse =>
          filterPJNFilesRequest({
            filters: getPJNFilePageId(pjnFile),
            client,
            response: firstPageResponse
          }),
        filterResponse =>
          getPjnFileRequest({ client, response: filterResponse, pjnFile }),
        ...nextSteps(client, loginResponse)
      ])()
    )(user, credential.id),
    PJN_LIMIT_OF_PROMISE_RETRIES
  ).catch(err => {
    logger.error(`Error getting file: ${mapFileToPjnId(pjnFile)}`);
    logger.error(err);
    return Promise.reject(err);
  });

const lastActionWasTodayOrYesterday = dateOfLastAction =>
  !!dateOfLastAction && isTodayOrYesterday(dateOfLastAction);

const updateLastActionUpdateDate = pjnFile =>
  findEntityByIdAndUpdate(pjnFile, { 'caseType.typeFields.lastActionsUpdateDate': currentDate() }, LegalCase);

const fileActionsPromises = (response, pjnFile, client) => [
  () => Promise.resolve(getNewOrderedFileActions(response, client, pjnFile)),
  fileActions => Promise.all(fileActions.map(updateFileAction(pjnFile, client))),
  () => updateLastActionUpdateDate(pjnFile)
];

const fileNotesPromises = (response, pjnFile, client) => [
  () => Promise.resolve(getNewFileNotes(client, pjnFile, response)),
  fileNotes => Promise.all(fileNotes.map(updateFileNote(pjnFile)))
];

const importAllPjnFileActionsOrNotes = (pjnFile, dateOfLastAction, client, response, pjnActionsAreMissing) =>
  composePromises([
    ...arrayIfCondition(
      lastActionWasTodayOrYesterday(dateOfLastAction) || pjnActionsAreMissing,
      fileActionsPromises(response, pjnFile, client)
    ),
    ...arrayIfCondition(itsTuesdayOrFriday(), fileNotesPromises(response, pjnFile, client))
  ])();

const importPjnFileActionsOrNotes = ({
  pjnFile,
  user,
  dateOfLastAction,
  requestStartsByAction,
  credentialId,
  pjnActionsAreMissing
}) =>
  requestStartsByAction(client => [
    response =>
      importAllPjnFileActionsOrNotes(pjnFile, dateOfLastAction, client, response, pjnActionsAreMissing)
  ])(pjnFile, user, { id: credentialId });

export const importMissingPJNFileInfo = (pjnFile, requestStartsByAction, credentialId) =>
  requestStartsByAction(client => [
    response =>
      composePromises([
        ...fileActionsPromises(response, pjnFile, client),
        ...fileNotesPromises(response, pjnFile, client),
        () => PjnAction.findOne({ pjnFile: pjnFile.id }, {}, { sort: { loadDate: -1 } }),
        lastAction =>
          lastAction?.loadDate &&
          findOneEntityAndUpdate(
            LegalCase,
            { _id: pjnFile.id },
            { 'caseType.typeFields.lastAction': lastAction.loadDate }
          )
      ])()
  ])(pjnFile, {}, { id: credentialId });

const actionsAreMissing = pjnFile => {
  const lastActionDate =
    pjnFile?.caseType?.typeFields?.lastAction && new Date(pjnFile.caseType.typeFields.lastAction).getTime();
  return composePromises([
    () => lastActionFromPjnFile(pjnFile),
    lastImportedAction => {
      const lastImportedActionDate =
        lastImportedAction?.[0]?.loadDate && new Date(lastImportedAction[0].loadDate).getTime();
      logger.info(
        `File: ${mapFileToPjnId(
          pjnFile
        )} | lastActionDate: ${lastActionDate} | lastImportedActionDate: ${lastImportedActionDate}`
      );
      return lastActionDate && lastImportedActionDate && lastActionDate !== lastImportedActionDate;
    }
  ])();
};

export const importPjnDetailIfNeeded = async (pjnFile, user, isFavorite = false, credentialId) => {
  const dateOfLastAction = isFavorite
    ? currentDate()
    : pjnFile?.caseType?.typeFields?.lastAction && new Date(pjnFile.caseType.typeFields.lastAction);
  const pjnActionsAreMissing = await actionsAreMissing(pjnFile);
  const detailIsNeeded =
    lastActionWasTodayOrYesterday(dateOfLastAction) || itsTuesdayOrFriday() || pjnActionsAreMissing;

  logger.info(
    `importPjnDetailIfNeeded: ${mapFileToPjnId(
      pjnFile
    )} | detailIsNeeded: ${detailIsNeeded} | dateOfLastAction: ${dateOfLastAction} | isFavorite: ${isFavorite} | credentialId: ${credentialId} | isCompletelyImportedPJNFile: ${isCompletelyImportedPJNFile(
      pjnFile
    )} | pjnActionsAreMissing: ${pjnActionsAreMissing}`
  );
  return isCompletelyImportedPJNFile(pjnFile) && detailIsNeeded
    ? Promise.resolve(
        importPjnFileActionsOrNotes({
          pjnFile,
          user,
          dateOfLastAction,
          requestStartsByAction: isFavorite
            ? requestStartsByGettingFavoritePjnFilePage
            : requestStartsByGettingPjnFilePage,
          credentialId,
          pjnActionsAreMissing
        })
      )
    : updateLastActionUpdateDate(pjnFile);
};

export const updateAllPJNCases = (lawyer, credential) => cases =>
  parallelSettledTasksWithLimit(
    cases.map((aCase, index) => () => {
      logger.info(`updating case ${aCase.caseType.typeFields.number}: ${index + 1} of ${cases.length}`);
      const dottedFields = convertToDotNotation(aCase);
      return composePromises([
        () =>
          findOneEntityAndUpdate(
            LegalCase,
            {
              'caseType.typeFields.number': aCase.caseType.typeFields.number,
              'caseType.typeFields.jurisdiction': aCase.caseType.typeFields.jurisdiction
            },
            dottedFields
          ),
        caseInDB => associateCredentialToFile(caseInDB, credential).then(() => caseInDB),
        legalCase => importPjnDetailIfNeeded(legalCase, lawyer, false, credential?.id)
      ])().catch(error => error.fileNotFound || logErrorAndReject(error, Error));
    }),
    PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL,
    `updateAllPJNCases for lawyer ${lawyer.email} id: ${lawyer.id} and credential ${credential.id}`
  );

const updateFileOtherTables =
  pjnFile =>
  ({
    caseType: {
      typeFields: { interveningParticipants, interveningExperts, interveningProsecutors, ...otherTypeFields }
    },
    ...otherFields
  }) => {
    const dottedFields = convertToDotNotation({
      caseType: { typeFields: { ...otherTypeFields } },
      ...otherFields
    });

    return Promise.all([
      ...valueOrEmptyArray(interveningParticipants?.map(updateFileParticipant(pjnFile))),
      ...valueOrEmptyArray(interveningExperts?.map(updateFileExpert(pjnFile))),
      ...valueOrEmptyArray(interveningProsecutors?.map(updateFileProsecutor(pjnFile))),
      LegalCase.findByIdAndUpdate(pjnFile.id, { $set: dottedFields }, { runValidators: true, strict: false })
    ]);
  };

export const updatePJNFileOtherTables =
  (user, appliedCredentials, isPublic = false) =>
  pjnFile => {
    const requestFileAction = isPublic
      ? requestStartsByGettingFavoritePjnFilePage
      : requestStartsByGettingPjnFilePage;
    const credential = filterCredentials(
      { credentials: appliedCredentials.map(({ id }) => id) },
      pjnFile.credentials
    )[0];

    return requestFileAction(client => [
      mapFileOtherTables(client, pjnFile, user),
      updateFileOtherTables(pjnFile)
    ])(pjnFile, user, credential);
  };

const updatePrivateAndPublicFilesOtherTables = (user, appliedCredentials) =>
  composePromises([
    () =>
      LegalCase.find({ 'credentials.id': { $in: appliedCredentials.map(({ id }) => id) }, isImported: true }),
    cases => [cases, cases.filter(({ credentials }) => credentials.some(credential => !credential.isPublic))],
    ([cases, privateCases]) => [
      privateCases,
      cases.filter(({ id }) => !privateCases.map(({ id: privateId }) => privateId).includes(id))
    ],
    ([privateCases, publicCases]) =>
      Promise.allSettled([
        ...privateCases.map(updatePJNFileOtherTables(user, appliedCredentials)),
        ...publicCases.map(updatePJNFileOtherTables(user, appliedCredentials, true))
      ])
  ])().catch(error => logErrorAndReject(error, PjnFilesOtherTablesUpdateError));

export const updatePJNFilesOtherTables = user =>
  composePromises([
    () => Workspace.findById(user.workspace),
    workspace => (workspace ? Promise.resolve(workspace) : Promise.reject(new WorkspaceNotFoundError())),
    workspace =>
      filterCredentials(
        workspace,
        user.credentials.map(id => ({ id }))
      ),
    appliedCredentials => updatePrivateAndPublicFilesOtherTables(user, appliedCredentials)
  ])();

export const updatePJNFiles = ({ response, client, lawyer, credential }) =>
  composePromises([
    () => logger.info(`credential: ${credential.id}`) || getPjnFilesFirstPageRequest({ response, client }),
    getAllPjnCases({ credentialId: credential.id, client }),
    cases => logger.info(`updating ${cases.length} cases`) || updateAllPJNCases(lawyer, credential)(cases),
    () => updateFavoritePJNFiles(response, client, lawyer, credential)
  ])().catch(error => logErrorAndReject(error, Error));

const updatePjnFileAndNotificationsByCredential = lawyer => credential => () =>
  retryPromiseNTimes(
    requestWithLogin(({ response, client }) =>
      parallelSettledTasksWithLimit(
        [
          () => updatePJNFiles({ response, client, lawyer, credential }),
          () => updateNotifications(client, credential?.id)
        ],
        1,
        `updatePjnFileAndNotificationsByCredential for lawyer ${lawyer.email} id: ${lawyer.id} and credential ${credential.id}`
      )
    )(lawyer, credential?.id),
    PJN_LIMIT_OF_PROMISE_RETRIES
  );

const isolatedGetCredentials = (lawyer, timeStamp) => session =>
  composePromises([
    () =>
      Credential.find(
        {
          lawyers: lawyer.id,
          updateTimestamp: { $ne: timeStamp }
        },
        null,
        { session }
      ),
    credentials =>
      Credential.updateMany(
        { _id: { $in: credentials.map(({ id }) => id) } },
        { updateTimestamp: timeStamp },
        { session }
      ).then(() => credentials)
  ])();

export const updatePJNFilesAndNotifications = timeStamp => lawyer =>
  composePromises([
    () => withTransactionAndResult(isolatedGetCredentials(lawyer, timeStamp)),
    credentials =>
      !isEmpty(credentials) &&
      parallelSettledTasksWithLimit(
        credentials.map(updatePjnFileAndNotificationsByCredential(lawyer)),
        1,
        `updatePJNFilesAndNotifications for lawyer ${lawyer.email} id: ${lawyer.id}`
      ),
    () => findEntityByIdAndUpdate(lawyer, { lastUpdateDate: currentDate() }, User)
  ])().catch(error =>
    Promise.reject(
      new PjnFilesUpdateError({ message: `Error updating PJN Files and Notifications: ${error}` })
    )
  );

export const updateAllLawyersFilesOtherTables = executeActionForEachLawyer(updatePJNFilesOtherTables);

export const updateAllLawyersFilesAndNotifications = composePromises([
  executeActionForEachLawyer(updatePJNFilesAndNotifications(currentDate())),
  executeActionForEachLawyer(sendNotifications),
  () => PjnAction.updateMany({ 
    $or: [
      { wasNotified: false },
      { wasNotified: { $exists: false } }
    ]
  }, { wasNotified: true }),
  () => PjnNotification.updateMany({ 
    $or: [
      { wasNotified: false },
      { wasNotified: { $exists: false } }
    ]
  }, { wasNotified: true })
]);

export const getImportedFileWithLastActionPDF = file =>
  PjnAction.findOne(
    { pjnFile: file.id, pdfUrl: { $exists: true } },
    {},
    { sort: { orderId: -1, loadDate: -1, presentationDate: -1 } }
  ).then(lastAction =>
    lastAction
      ? {
          lastActionPdfUrl: getPdfLocalUrl({
            pdfUrl: lastAction?.pdfUrl,
            entity: ENTITIES_WITH_PDF.ACTIONS,
            entityId: lastAction?.id
          }),
          file
        }
      : { file }
  );

export const getImportedFileWithAssignmentAndLastActionPDF = (legalCase, workspace, user) =>
  composePromises([
    () => getImportedFileWithLastActionPDF(legalCase),
    ({ lastActionPdfUrl, file }) =>
      Assignment.findOne({ legalCase: file.id, workspace: workspace.id })
        .populate('assignees', 'name surname picture')
        .then(assignment => ({
          lastActionPdfUrl,
          file,
          assignment,
          particularNotificationConfig: user?.particularNotifications?.id(legalCase.id)
        }))
  ])();

const getAssignmentAndLastActionPDF = (workspace, user) => file =>
  workspace.importedCases.includes(file.id)
    ? getImportedFileWithAssignmentAndLastActionPDF(file, workspace, user)
    : Promise.resolve({ file });

export const getAllAssignmentsAndLastActionPDF = (workspace, user) => files =>
  Promise.all(files.map(getAssignmentAndLastActionPDF(workspace, user)));

export const updateMissingActions = (pjnFile, credentialId, requestStartsMethod) =>
  requestStartsMethod(client => [
    response => getAllOrderedFileActions({ client, response, pjnFile }),
    ({ actions: fileActions }) => upsertFileActions(fileActions, pjnFile.id),
    () => updateMissingActionsPDFs(pjnFile, client)
  ])(pjnFile, {}, { id: credentialId });

export const downloadMissingActionPDFs = (pjnFile, credentialId, requestStartsMethod) =>
  requestStartsMethod(client => [() => updateMissingActionsPDFs(pjnFile, client)])(
    pjnFile,
    {},
    { id: credentialId }
  );

export const validateLeaveNote = (id, user) => legalCase =>
  composePromises([
    () => Workspace.findById(user.workspace),
    workspace => (workspace ? Promise.resolve(workspace) : Promise.reject(new WorkspaceNotFoundError())),
    workspace => validateEntity(legalCase, getAssignOrLeaveNoteFileValidations(id, workspace, user))
  ])();

const aggregateScheduledFilesByWorkspace = () =>
  Workspace.aggregate([
    createUnwindAggregation('$pendingCases'),
    createGroupAggregation('$_id', {
      workspace: { $first: '$_id' },
      legalcases: {
        $push: {
          legalcase: '$pendingCases',
          workspace_id: '$_id'
        }
      }
    }),
    createUnwindAggregation('$legalcases', false, 'case_index'),
    createProjectAggregation({
      legalcase: '$legalcases.legalcase',
      workspace_id: '$legalcases.workspace_id',
      case_index: 1
    }),
    { $sort: { case_index: 1, workspace_id: 1 } },
    { $limit: Number(MAX_CASES_IMPORT_PER_MINUTE) }
  ]);

export const importScheduledPJNFiles = () =>
  composePromises([
    () => Promise.resolve(logger.info('Starting import job for scheduled files')),
    () => aggregateScheduledFilesByWorkspace(),
    aggregationResult => LegalCase.find({ _id: { $in: aggregationResult.map(result => result.legalcase) } }),
    cases =>
      parallelTasksWithLimit(
        cases.map(aCase => importFileJob({ key: aCase.importedBy, value: aCase.id })),
        2
      ),
    () => Promise.resolve(logger.info('Finished import job for scheduled files'))
  ])();

export const deleteLegalCaseFromWorkspace = (legalCaseId, workspaceId) =>
  composePromises([
    () =>
      Promise.all([
        Workspace.findByIdAndUpdate(workspaceId, {
          $pull: { importedCases: legalCaseId }
        }),
        LegalCase.findByIdAndUpdate(
          legalCaseId,
          {
            $push: { deletedFromWorkspaces: workspaceId }
          },
          { new: true }
        )
      ]),
    ([, legalCase]) =>
      DeletedLegalCase.create({
        legalCase: legalCaseId,
        workspace: workspaceId,
        credentials: legalCase.credentials
      })
  ])();
