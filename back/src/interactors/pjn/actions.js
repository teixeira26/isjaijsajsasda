import { asyncify, detectSeries } from 'async';
import { addHours } from '@Zerf-dev/utils';
import { load as cheerioLoad } from 'cheerio';

import { logger } from '#logger';

import { uploadActionPdfToS3 } from './fileDetail.js';
import { hasToNotifyAction } from './notifications.js';

import {
  HISTORIC_ACTIONS_SELECTOR,
  HISTORIC_ACTIONS_TABLE_NEXT_BUTTON_SELECTOR
} from '#selectors/pjn/historicActions.js';
import { PJN_FILE_HISTORIC_ACTIONS_PAGE } from '#constants/pjn/files.js';
import { isEmpty } from '#utils/array/index.js';
import { findOneEntityAndInsertIfNotExists, idsAreEqual } from '#utils/mongoose.js';
import { composePromises, parallelTasksWithLimit } from '#utils/promises.js';
import { getAllMatchedStrings, getMatchedString } from '#utils/regex.js';
import {
  getInnerHTML,
  getResponseElementBySelector,
  getResponseElementsBySelector,
  getResponseElementById
} from '#utils/scraping.js';
import { replaceAll, startsWith } from '#utils/string/index.js';
import { FILE_ACTIONS_SELECTOR } from '#selectors/pjn/actions.js';
import {
  getActualActionsRequest,
  getHistoricViewRequest,
  getPjnFileActionsRequest,
  getPjnFileActionsRequestTest
} from '#scrapers/pjn/actions.js';
import {
  ACTION_DOCUMENT_QUERY_PARAMS_REGEX,
  ACTION_FIELDS_REGEX,
  ACTION_PDF_QUERY_PARAMS_REGEX
} from '#regex/pjn/actions.js';
import { matchByLawyerIdAggregation, PjnAction } from '#models/pjn/pjnAction.js';
import { mapActionFields, mapFieldsToAction } from '#mappers/pjn/actions.js';
import { sendActionsMentionsEmail, sendActionsNotificationsEmail } from '#mailers/pjnActions.js';
import {
  PJN_ACTION_DOCUMENT_URL,
  PJN_ACTION_PDF_URL,
  PJN_ACTION_PDF_URL_REGEX
} from '#constants/pjn/actions.js';
import { encodeLowerCase } from '#helpers/string.js';
import { removeId } from '#helpers/mongo.js';
import { mapFileToPjnId } from '#mappers/pjn/files.js';
import { areSameDay } from '#utils/date/index.js';
import { saveHtmlSnapshot } from '#utils/saveHtmlSnapshot.js';

const actionsThatNeedToBeNotified = (actions, user) =>
  Promise.resolve(actions.filter(hasToNotifyAction(user)));

const sendEmailIfNeeded = user => actions =>
  actionsThatNeedToBeNotified(actions, user).then(
    filteredActions => !isEmpty(filteredActions) && sendActionsNotificationsEmail(user, filteredActions)
  );

export const sendNewActionsEmail = user => () =>
  composePromises([() => PjnAction.aggregate(matchByLawyerIdAggregation(user)), sendEmailIfNeeded(user)])();

const getActionFields = pjnFile => action => {
  const innerHtml = getInnerHTML(action);
  const pdfQueryParams = replaceAll(getMatchedString(innerHtml, ACTION_PDF_QUERY_PARAMS_REGEX), 'amp;', '');
  const extraDocumentParams = replaceAll(
    getMatchedString(innerHtml, ACTION_DOCUMENT_QUERY_PARAMS_REGEX),
    'amp;',
    ''
  );
  const pjnPdfUrl = pdfQueryParams && `${PJN_ACTION_PDF_URL}${pdfQueryParams}`;
  const documentUrl = extraDocumentParams && `${PJN_ACTION_DOCUMENT_URL}${extraDocumentParams}`;
  const otherFields = getAllMatchedStrings(innerHtml, ACTION_FIELDS_REGEX, 2);
  const mappedFields = mapActionFields(documentUrl, pjnPdfUrl, otherFields);
  return mapFieldsToAction(pjnFile, mappedFields);
};

export const getFileActions = (response, pjnFile, selector = FILE_ACTIONS_SELECTOR) => {
  const actions = getResponseElementsBySelector(response, selector);
  return [...actions].map(getActionFields(pjnFile));
};
const getOtherPagesOfFileActions = ({ response, client, nextButtonHtml, pjnFile }) => {
  console.info('📘 Iniciando getOtherPagesOfFileActions');
  console.info(`🧩 nextButtonHtml:\n${nextButtonHtml}`);

  if (!nextButtonHtml) {
    console.warn('⚠️ nextButtonHtml es undefined. Retornando acciones vacías.');
    return Promise.resolve([]);
  }

  try {
    const promise = getPjnFileActionsRequestTest({
      client,
      response,
      nextButton: nextButtonHtml
    });

    if (!promise || typeof promise.then !== 'function') {
      console.error('❌ getPjnFileActionsRequestTest no retornó una promesa válida');
      return Promise.resolve([]);
    }

    return promise
      .then(actualResponse => {
        console.log('✅ Respuesta recibida de getPjnFileActionsRequestTest');

        if (!actualResponse || !actualResponse.data) {
          console.warn('⚠️ La respuesta no tiene contenido válido');
          return [];
        }

        // Guardar snapshot para analizar el contenido
        saveHtmlSnapshot(actualResponse, 'nextPageNel');

        console.log('🔍 Inspección previa a getActualAndNextActionPages');
        console.log('📄 URL:', actualResponse?.config?.url);
        console.log('📦 Status:', actualResponse?.status);
        console.log('📏 HTML Length:', actualResponse?.data?.length);
        console.log('🗂 Headers:', actualResponse?.headers);

        // Mostrar primeros caracteres del HTML para ver si es login/error
        console.log('🔍 Primeros 300 chars del HTML:', actualResponse.data.slice(0, 300));
        return getActualAndNextActionPages({
          response,
          actualResponse,
          client,
          pjnFile
        });
      })
      .catch(err => {
        console.error('❌ Error navegando a otras páginas de acciones');
        console.log(err);
        console.error(err.message || err);
        return [];
      });
  } catch (err) {
    console.error('❌ Excepción atrapada en getOtherPagesOfFileActions');
    console.error(err.message || err);
    return Promise.resolve([]);
  }
};

export const getLastPaginationNumber = response => {
  const PAGINATION_BUTTONS_SELECTOR =
    'div.text-center.background-gradient-blue > ul.pagination > li > a > span';

  const elements = getResponseElementsBySelector(response, PAGINATION_BUTTONS_SELECTOR);

  if (!elements || elements.length === 0) {
    console.warn('⚠️ No se encontraron botones de paginación.');
    return null;
  }

  const lastElement = elements[elements.length - 1];
  const lastNumber = lastElement?.children?.[0]?.data?.trim();

  if (!lastNumber || isNaN(parseInt(lastNumber))) {
    console.warn('⚠️ No se pudo extraer un número válido del último botón de paginación.');
    return null;
  }

  console.log(`🔢 Última página detectada: ${lastNumber}`);
  return parseInt(lastNumber);
};

// eslint-disable-next-line max-statements
export const getActualAndNextActionPages = ({ response, actualResponse = response, client, pjnFile }) => {
  console.log('🔍 Entrando en getActualAndNextActionPages');

  const actualPageActions = getFileActions(actualResponse, pjnFile);
  console.log(`📄 Acciones encontradas en página actual: ${actualPageActions.length}`);

  const NAVIGATOR = 'div.text-center.background-gradient-blue > ul.pagination > li > a > span';

  const navigatorElement = getResponseElementsBySelector(actualResponse, NAVIGATOR);

  const navChildrenCount = navigatorElement?.length || 0;
  console.log(`📌 Cantidad de páginas navegables detectadas: ${navChildrenCount}`);

  // Guardar HTML para inspección manual
  saveHtmlSnapshot(actualResponse, 'actualAndNext');

  if (navChildrenCount === 0) {
    console.warn('⚠️ No se encontraron elementos de paginación. Retornando solo acciones actuales.');
    return Promise.resolve(actualPageActions);
  }

  const ACTUAL_BUTTON = 'div.text-center.background-gradient-blue > ul > li.active > a > span';
  const actualButtonElement = getResponseElementBySelector(actualResponse, ACTUAL_BUTTON);

  if (!actualButtonElement) {
    console.warn('⚠️ No se encontró el botón de página actual. Retornando solo acciones actuales.');
    return Promise.resolve(actualPageActions);
  }

  const pageNumber = actualButtonElement?.children?.[0]?.data || actualButtonElement?.textContent || null;
  console.log(`📍 Página actual detectada: ${pageNumber}`);
  console.log(`🌀 Re-entrando en getActualAndNextActionPages con página ${pageNumber}`);

  if (!pageNumber) {
    console.error('❌ No se pudo extraer el número de página actual.');
    return Promise.resolve(actualPageActions);
  }

  if (parseInt(pageNumber) === navChildrenCount) {
    console.log('✅ Última página detectada. No hay siguientes.');
    return Promise.resolve(actualPageActions);
  } 
  console.log('📍pageNumber', pageNumber);
  
  const nextButtonId = `tablaConsultaLista:tablaConsultaForm:j_idt275:j_idt285:${pageNumber}:j_idt287`;
  const nextButton = getResponseElementById(actualResponse, nextButtonId);

  if (!nextButton) {
    console.warn(`⚠️ No se encontró el botón siguiente con ID: ${nextButtonId}`);
    return Promise.resolve(actualPageActions);
  }

  const nextButtonHtml = cheerioLoad('').html(nextButton);
  console.log(`➡️ Navegando a página siguiente con ID: ${nextButtonId}`);
  console.log(`➡️ nextButton: ${nextButton}`);
  console.log(`➡️ nextButtonHtml: ${nextButtonHtml}`);

  return getOtherPagesOfFileActions({
    response,
    client,
    nextButtonHtml,
    pjnFile
  }).then(nextActions => {
    console.log(`📦 Acciones siguientes encontradas: ${nextActions.length}`);
    console.log(nextActions);
    return [...actualPageActions, ...nextActions];
  });
};

const getOtherPagesOfHistoricActions = ({ response, client, nextButton, pjnFile }) =>
  getPjnFileActionsRequest({
    client,
    response,
    nextButton,
    url: PJN_FILE_HISTORIC_ACTIONS_PAGE
  }).then(actualResponse =>
    // eslint-disable-next-line no-use-before-define
    getActualAndNextHistoricActions({
      response,
      actualResponse,
      client,
      pjnFile
    })
  );

// eslint-disable-next-line id-length
const getActualAndNextHistoricActions = ({ response, actualResponse = response, client, pjnFile }) => {
  const actualPageActions = getFileActions(actualResponse, pjnFile, HISTORIC_ACTIONS_SELECTOR);
  const nextButton = getResponseElementBySelector(actualResponse, HISTORIC_ACTIONS_TABLE_NEXT_BUTTON_SELECTOR)
    ?.attribs?.name;
  return nextButton
    ? getOtherPagesOfHistoricActions({
        response,
        client,
        nextButton,
        pjnFile
      }).then(actions => [...actualPageActions, ...actions])
    : Promise.resolve(actualPageActions);
};

const getHistoricResponseAndActions = ({ client, response, pjnFile }) =>
  composePromises([
    () => getHistoricViewRequest({ client, response }),
    historicResponse =>
      getActualAndNextHistoricActions({
        response: historicResponse,
        client,
        pjnFile
      }).then(historicActions => [historicResponse, historicActions]),
    ([historicResponse, historicActions]) =>
      getActualActionsRequest({ client, response: historicResponse }).then(actualResponse => [
        actualResponse,
        historicActions
      ])
  ])();

const orderFileActions = startingPoint => actions =>
  actions.map((action, index) => {
    action.orderId = actions.length - 1 - index + startingPoint;
    return action;
  });

const isSameAction = (action1, action2) =>
  action1?.type === action2?.type &&
  areSameDay(addHours(new Date(action1?.loadDate), 3), action2?.loadDate) &&
  action1?.description === action2?.description;

const findActionByOrderId = (action, orderId) =>
  PjnAction.findOne({
    orderId,
    pjnFile: action.pjnFile
  });

const findPreviousActionFromAction = action => findActionByOrderId(action, action.orderId - 1);

const verifyIfActionExists = (action, pjnActions, pjnActionIndex) => {
  if (!action) {
    return Promise.resolve(false);
  }
  const previousActionInPjn = pjnActions.slice(pjnActionIndex + 1, pjnActionIndex + 2);
  return composePromises([
    () => findPreviousActionFromAction(action),
    previousAction => isSameAction(previousAction, previousActionInPjn[0])
  ])();
};

const findExistingAction =
  (pjnFile, actions, timestamp) =>
  ([fileAction, pjnActionIndex]) =>
    composePromises([
      () =>
        PjnAction.find(
          {
            type: fileAction.type,
            loadDate: fileAction.loadDate,
            description: encodeLowerCase(fileAction.description),
            pjnFile: pjnFile.id,
            lastTimeChecked: { $ne: timestamp }
          },
          null,
          {
            sort: { orderId: -1 },
            limit: 1
          }
        ),
      foundActions =>
        foundActions.length > 1
          ? PjnAction.findByIdAndUpdate(foundActions[0].id, {
              lastTimeChecked: timestamp
            })
          : Promise.resolve(foundActions[0]),
      foundAction => verifyIfActionExists(foundAction, actions, pjnActionIndex, timestamp)
    ])();

const findFirstExistingActionIndex = async ({ pjnFile, actions, client, response, executionCount }) => {
  const timestamp = new Date().getTime();
  const result = await detectSeries(
    actions?.map((action, index) => [action, index]),
    asyncify(findExistingAction(pjnFile, actions, timestamp))
  );
  logger.info(`Finding actions for file ${mapFileToPjnId(pjnFile)}. Execution count: ${executionCount}`);
  logger.info(`Result: ${result}`);
  return result || executionCount
    ? { actions, amountOfNewActions: result[1] }
    : getActualAndNextActionPages({ client, response, pjnFile }).then(actionsInAllPages =>
        findFirstExistingActionIndex({
          pjnFile,
          actions: actionsInAllPages,
          client,
          response,
          executionCount: executionCount + 1
        })
      );
};

export const lastActionFromPjnFile = pjnFile =>
  PjnAction.find({ pjnFile: pjnFile.id }, null, {
    sort: { loadDate: -1, orderId: -1 },
    limit: 1
  });

export const getNewOrderedFileActions = async (response, client, pjnFile) => {
  const lastAction = await lastActionFromPjnFile(pjnFile);
  const actions = getFileActions(response, pjnFile);
  const result = await findFirstExistingActionIndex({
    pjnFile,
    actions,
    client,
    response,
    executionCount: 0
  });
  logger.info(`Amount of new actions: ${result.amountOfNewActions} for file ${mapFileToPjnId(pjnFile)}`);
  return orderFileActions(lastAction?.[0]?.orderId + 1)(result.actions.slice(0, result.amountOfNewActions));
};

export const getAllOrderedFileActions = ({ response, client, pjnFile }) => {
  if (!response || !response.data) {
    console.log({ response });
    throw new Error('❌ Respuesta inválida en getAllOrderedFileActions');
  }

  console.log('✅ Respuesta en getAllOrderedFileActions');
  saveHtmlSnapshot(response, 'actionsPage'); // << 👈 guardás snapshot acá

  return composePromises([
    () => getActualAndNextActionPages({ client, response, pjnFile }),
    actualActions =>
      getHistoricResponseAndActions({ client, response, pjnFile }).then(
        ([actualResponse, historicActions]) => ({
          actualResponse,
          actions: [...actualActions, ...historicActions]
        })
      ),
    ({ actualResponse, actions }) => ({
      actualResponse,
      actions: orderFileActions(0)(actions)
    })
  ])();
};
export const updateFileAction = (pjnFile, client) => fileAction =>
  findOneEntityAndInsertIfNotExists(
    PjnAction,
    {
      type: fileAction.type,
      loadDate: fileAction.loadDate,
      description: fileAction.description,
      pjnFile: pjnFile.id,
      presentationDate: pjnFile.presentationDate,
      orderId: pjnFile.orderId
    },
    // eslint-disable-next-line no-underscore-dangle
    { ...fileAction._doc, wasNotified: false }
  ).then(action => startsWith(action.pdfUrl, PJN_ACTION_PDF_URL) && uploadActionPdfToS3(action, client));

export const updateMissingActionsPDFs = (pjnFile, client) =>
  composePromises([
    () =>
      PjnAction.find({
        pjnFile: pjnFile.id,
        pdfUrl: { $regex: PJN_ACTION_PDF_URL_REGEX }
      }),
    actions =>
      parallelTasksWithLimit(
        actions.map(action => () => uploadActionPdfToS3(action, client)),
        5
      )
  ])();

const mapActionToUpdateObject = pjnFileId => action => ({
  updateOne: {
    filter: {
      pjnFile: pjnFileId,
      orderId: action.orderId
    },
    update: {
      $set: removeId(action.toObject())
    },
    upsert: true
  }
});

export const upsertFileActions = (actions, pjnFileId) =>
  PjnAction.bulkWrite(actions.map(mapActionToUpdateObject(pjnFileId)));

const filterComments = (comments, workspace) =>
  comments.filter(comment => !idsAreEqual(comment.workspace, workspace));

export const updateActionWithComments = ({ comments, ...restBody }, id, user) =>
  composePromises([
    () =>
      PjnAction.findByIdAndUpdate(id, { $set: restBody }, { runValidators: true, strict: false, new: true }),
    action =>
      comments &&
      PjnAction.findByIdAndUpdate(
        id,
        {
          $set: {
            comments: [...filterComments(action.comments, user.workspace), ...comments]
          }
        },
        { runValidators: true, strict: false }
      ).then(() => action),
    action =>
      comments &&
      Promise.all(
        comments.map(
          comment =>
            comment?.mentions &&
            !isEmpty(comment?.mentions) &&
            sendActionsMentionsEmail(user, action, comment)
        )
      )
  ])();
