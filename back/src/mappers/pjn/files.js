import {
  FILE_JURISDICTION_END_INDEX,
  FILE_JURISDICTION_START_INDEX,
  FILE_NUMBER_START_INDEX
} from '#constants/pjn/files.js';
import { createLegalCase } from '#models/cases.js';
import { formatToMMDDDate } from '#utils/date/index.js';
import { getFieldIfExists, getValueOrEmptyString } from '#utils/object/index.js';
import { getViewState } from '#interactors/pjn/pjn.js';
import { getInnerHTML } from '#utils/scraping.js';
import { mapAssignees } from '#mappers/workspace.js';

export const mapFileToPjnId = pjnFile =>
  `${pjnFile?.caseType?.typeFields?.jurisdiction}${pjnFile?.caseType?.typeFields?.number}`;

export const mapToTypeFields = ([number, dependence, cover, status, lastAction]) => ({
  number: number.slice(FILE_NUMBER_START_INDEX),
  jurisdiction: number.slice(FILE_JURISDICTION_START_INDEX, FILE_JURISDICTION_END_INDEX),
  status,
  dependence,
  cover,
  ...getFieldIfExists(lastAction, 'lastAction', value => new Date(formatToMMDDDate(value)))
});

export const mapToLegalCases = aCase => {
  const fields = [...getInnerHTML(aCase).matchAll(/<td class="column">(.*)<\/td>/g)].map(match => match[1]);
  return createLegalCase(fields);
};

export const mapPjnFileDetail = ({
  assignment,
  lawyer,
  id,
  credentials,
  isPublic,
  caseType: {
    typeFields: {
      number,
      jurisdiction,
      dependence,
      cover,
      status,
      interveningExperts,
      interveningParticipants,
      interveningProsecutors,
      lastActionsUpdateDate
    }
  }
}) => ({
  lawyer,
  jurisdiction,
  id,
  isPublic,
  number,
  dependence,
  cover,
  status,
  interveningExperts,
  interveningParticipants,
  interveningProsecutors,
  credentials,
  part: assignment?.part,
  fileState: assignment?.fileState,
  lastActionsUpdateDate,
  assignees: mapAssignees(assignment?.assignees || [])
});

// Body that pjn needs to get data from files
export const getPjnFilesRequestData = ({ viewState, tableId }) => ({
  'tablaConsultaLista:tablaConsultaForm': 'tablaConsultaLista:tablaConsultaForm',
  'javax.faces.ViewState': viewState,
  'javax.faces.source': tableId,
  'javax.faces.partial.event': 'click',
  'javax.faces.partial.execute': `${tableId} @component`,
  'javax.faces.partial.render': '@component',
  conversationPropagation: 'join',
  'org.richfaces.ajax.component': tableId,
  [tableId]: tableId,
  rfExt: 'null',
  'AJAX:EVENTS_COUNT': '1',
  'javax.faces.partial.ajax': 'true'
});

export const getPjnFavoriteFilesRequestData = ({ viewState, tableId }) => ({
  'j_idt166:tablaConsultaForm': 'j_idt166:tablaConsultaForm',
  'javax.faces.ViewState': viewState,
  'javax.faces.source': tableId,
  'javax.faces.partial.event': 'click',
  'javax.faces.partial.execute': `${tableId} @component`,
  'javax.faces.partial.render': '@component',
  conversationPropagation: 'join',
  'org.richfaces.ajax.component': tableId,
  [tableId]: tableId,
  rfExt: 'null',
  'AJAX:EVENTS_COUNT': '1',
  'javax.faces.partial.ajax': 'true'
});

export const getPjnFilterFilesRequestData = ({ formId, filters, response }) => ({
  [formId]: formId,
  [`${formId}:camara`]: getValueOrEmptyString(filters.jurisdiction),
  [`${formId}:j_idt116:numero`]: getValueOrEmptyString(filters.number),
  [`${formId}:j_idt118:anio`]: getValueOrEmptyString(filters.year),
  [`${formId}:caratula`]: getValueOrEmptyString(filters.cover),
  [`${formId}:situation`]: getValueOrEmptyString(filters.status),
  [`${formId}:consultaFiltroSearchButtonSAU`]: 'Consultar',
  'javax.faces.ViewState': getViewState(response)
});

export const getPjnFavFilterRequestData = ({ formId, filters, response }) => ({
  [formId]: formId,
  [`${formId}:camara`]: getValueOrEmptyString(filters.jurisdiction),
  [`${formId}:j_idt109:numero`]: getValueOrEmptyString(filters.number),
  [`${formId}:j_idt111:anio`]: getValueOrEmptyString(filters.year),
  [`${formId}:caratula`]: getValueOrEmptyString(filters.cover),
  [`${formId}:situation`]: getValueOrEmptyString(filters.status),
  [`${formId}:consultaFiltroSearchButtonFavoritos`]: 'Consultar',
  'javax.faces.ViewState': getViewState(response)
});

export const leaveNoteRequestData = ({ response, formId }) => ({
  [formId]: formId,
  'javax.faces.ViewState': getViewState(response),
  'javax.faces.source': `${formId}:botonAceptar`,
  'javax.faces.partial.event': 'click',
  'javax.faces.partial.execute': `${formId}:botonAceptar @component`,
  'javax.faces.partial.render': '@component',
  'org.richfaces.ajax.component': `${formId}:botonAceptar`,
  [`${formId}:botonAceptar`]: `${formId}:botonAceptar`,
  rfExt: 'null',
  'AJAX:EVENTS_COUNT': '1',
  'javax.faces.partial.ajax': 'true'
});

export const markAsFavoriteRequestData = ({ response }) => ({
  expediente: 'expediente',
  'expediente:j_idt90:j_idt96': 'expediente:j_idt90:j_idt96',
  'javax.faces.ViewState': getViewState(response),
  'expediente:j_idt90:j_idt91_collapsed': 'false',
  'expediente:expedienteTab-value': 'actuaciones',
  'expediente:checkBoxOtrasActuacionesId': 'on',
  'javax.faces.source': 'expediente:j_idt90:j_idt96:favorito:outputLink',
  'javax.faces.partial.event': 'click',
  'javax.faces.partial.execute':
    'expediente:j_idt90:j_idt96:favorito:outputLink expediente:j_idt90:j_idt96:favorito:outputLink',
  'javax.faces.partial.render': 'expediente:j_idt90:j_idt96:favorito:outputLink',
  'javax.faces.behavior.event': 'action',
  'AJAX:EVENTS_COUNT': '1',
  rfExt: 'null',
  'javax.faces.partial.ajax': 'true'
});

export const getFilesPageById = id => `${process.env.FRONTEND_URL}/files/${id}`;

export const getActionsPageById = (legalCaseId, actionId) =>
  `${getFilesPageById(legalCaseId)}?action=${actionId}`;

export const getPjnFileDescription = ({ number, cover }) => (number ? `[${number}] ${cover}` : '');
