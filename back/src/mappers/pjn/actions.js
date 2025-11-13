import { removeEmptyKeys, getFieldIfExists } from '#utils/object/index.js';
import { getViewState } from '#interactors/pjn/pjn.js';
import { PjnAction } from '#models/pjn/pjnAction.js';
import User from '#models/users.js';
import { buildDateAndHour, buildDateDDMMYYY, buildDateDDMMYYYUTC, formatToMMDDDate, setTimezone } from '#utils/date/index.js';
import { getPdfLocalUrl } from '#utils/pdf.js';
import { ENTITIES_WITH_PDF } from '#constants/files.js';
import { idsAreEqual } from '#utils/mongoose.js';
import { PJN_FILE_ARRAY_FIELD_NAME } from '#constants/pjn/pjn.js';
import { decodeHtmlEntities } from '#helpers/string.js';

const getPresentationDate = aDate => {
  const newDate = new Date();
  const [date, hour] = aDate.split(' ');
  const [day, month, year] = date.split('/');
  const [hours, minutes] = hour.split(':');
  newDate.setDate(day);
  newDate.setMonth(month - 1);
  newDate.setFullYear(year);
  newDate.setHours(hours);
  newDate.setMinutes(minutes);
  newDate.setSeconds(0);
  newDate.setMilliseconds(0);
  return newDate;
};

export const mapFieldsToAction = (
  pjnFile,
  { otherFields: [loadDate, type, description], pdfUrl, extraDocumentUrl }
) => {
  const presentationDate = description?.match(/ \[Presentado (.*)\]/);
  const action = {
    type,
    pjnFile: pjnFile.id,
    description: description?.replace(presentationDate?.[0], ''),
    presentationDate: presentationDate && getPresentationDate(presentationDate?.[1]),
    pdfUrl,
    extraDocumentUrl,
    ...getFieldIfExists(loadDate, 'loadDate', value => new Date(formatToMMDDDate(value)))
  };
  return new PjnAction(removeEmptyKeys(action));
};

export const mapActionFields = (documentUrl, s3PdfUrl, otherFields) => ({
  otherFields,
  ...(documentUrl ? { extraDocumentUrl: documentUrl } : {}),
  ...(s3PdfUrl ? { pdfUrl: s3PdfUrl } : {})
});

const mapComment = ({ content, user, date, _id }) =>
  User.findById(user).then(aUser => ({
    id: _id,
    content,
    date: buildDateAndHour(setTimezone(date)),
    rawDate: date,
    user: { name: aUser.name, surname: aUser.surname, picture: aUser.picture, id: aUser.id }
  }));

export const mapLegalAction = ({ id, description, type, pdfUrl, loadDate, presentationDate }, isPublic = false) => ({
  id,
  type,
  description,
  pdfUrl: getPdfLocalUrl({ pdfUrl, entity: ENTITIES_WITH_PDF.ACTIONS, entityId: id }),
  loadDate: loadDate ? (isPublic ? buildDateDDMMYYYUTC(loadDate) : buildDateDDMMYYY(loadDate)) : '',
  presentationDate: presentationDate ? buildDateAndHour(presentationDate) : ''
});

export const filterDuplicatedActions = (actions, listFieldType) =>
  listFieldType === PJN_FILE_ARRAY_FIELD_NAME.ACTIONS
    ? Object.values(
        actions.reduce((acc, item) => {
          const key = `${item.type}-${item.description}-${item.loadDate}-${item.presentationDate}-${item.orderId}`;
          acc[key] = acc[key] || item;
          return acc;
        }, {})
      )
    : actions;

export const mapLegalActionWithComments = (
  { id, description, type, pdfUrl, extraDocumentUrl, loadDate, presentationDate, comments, orderId },
  { workspace }
) =>
  Promise.all(comments.filter(comment => idsAreEqual(comment.workspace, workspace)).map(mapComment)).then(
    mappedComments => ({
      id,
      type,
      description: decodeHtmlEntities(description),
      pdfUrl: getPdfLocalUrl({ pdfUrl, entity: ENTITIES_WITH_PDF.ACTIONS, entityId: id }),
      extraDocumentUrl,
      ...getFieldIfExists(mappedComments, 'comments'),
      loadDate: loadDate ? buildDateDDMMYYY(loadDate) : '',
      presentationDate: presentationDate ? buildDateAndHour(presentationDate) : '',
      orderId
    })
  );

export const mapLegalActionWithCommentsPublic = (
  { id, description, type, pdfUrl, extraDocumentUrl, loadDate, presentationDate, comments, orderId },
  { workspace }
) =>
  Promise.all(comments.filter(comment => idsAreEqual(comment.workspace, workspace)).map(mapComment)).then(
    mappedComments => ({
      id,
      type,
      description: decodeHtmlEntities(description),
      pdfUrl: getPdfLocalUrl({ pdfUrl, entity: ENTITIES_WITH_PDF.ACTIONS, entityId: id }),
      extraDocumentUrl,
      ...getFieldIfExists(mappedComments, 'comments'),
      loadDate: loadDate ? buildDateDDMMYYYUTC(loadDate) : '',
      presentationDate: presentationDate ? buildDateAndHour(presentationDate) : '',
      orderId
    })
  );

export const getPjnActionsRequestData = ({ fileId, fileIdCollapsed, nextButton, response }) => ({
  expediente: 'expediente',
  [fileId]: fileId,
  'javax.faces.ViewState': getViewState(response),
  [fileIdCollapsed]: false,
  'expediente:expedienteTab-value': 'actuaciones',
  'expediente:checkBoxOtrasActuacionesId': 'on',
  'javax.faces.partial.event': 'click',
  'javax.faces.partial.render': '@component',
  rfExt: 'null',
  'AJAX:EVENTS_COUNT': '1',
  'javax.faces.partial.ajax': 'true',
  'javax.faces.source': nextButton,
  'javax.faces.partial.execute': `${nextButton} @component`,
  'org.richfaces.ajax.component': nextButton,
  [nextButton]: nextButton
});

export const getPjnActionsRequestDataFav = ({ nextButton, response }) => {
  // eslint-disable-next-line no-use-before-define
  const buttonId = getOnClickButtonId(nextButton);
  const formName = 'tablaConsultaLista:tablaConsultaForm';
  const viewState = getViewState(response); // debería tomarlo desde input[name="javax.faces.ViewState"]

  return {
    [formName]: formName,
    'javax.faces.ViewState': viewState,
    [buttonId]: buttonId
  };
};
const getActionsRequestData = response => ({
  expediente: 'expediente',
  'javax.faces.ViewState': getViewState(response),
  'expediente:checkBoxOtrasActuacionesId': 'on',
  conversationPropagation: 'join'
});

export const getOnClickButtonId = html => {
  const match = html?.match(/id="([^"]+)"/);
  return match?.[1] || '';
};

export const getHistoricActionsRequestData = response => ({
  ...getActionsRequestData(response),
  'expediente:j_idt90:j_idt96': 'expediente:j_idt90:j_idt96',
  'expediente:j_idt90:j_idt91_collapsed': 'false',
  'expediente:expedienteTab-value': 'actuaciones',
  'expediente:j_idt241': 'expediente:j_idt241'
});

export const getActualActionsRequestData = response => ({
  ...getActionsRequestData(response),
  'expediente:j_idt85:j_idt91': 'expediente:j_idt85:j_idt91',
  'expediente:j_idt85:j_idt86_collapsed': 'false',
  'expediente:j_idt223': 'expediente:j_idt223'
});

export const getPjnActionDescription = legalAction =>
  legalAction ? `[${buildDateDDMMYYY(legalAction?.loadDate)}] ${legalAction?.description}` : '';
