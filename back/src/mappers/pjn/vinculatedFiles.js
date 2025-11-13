/* eslint-disable id-length */
import { getViewState } from '#interactors/pjn/pjn.js';

export const getPjnVinculatedFilesRequestData = ({ response, fileId, fileIdCollapsed, data }) => ({
  expediente: 'expediente',
  [fileId]: fileId,
  'javax.faces.ViewState': getViewState(response, data),
  [fileIdCollapsed]: 'false',
  'expediente:j_idt90:j_idt91_collapsed': false,
  'expediente:expedienteTab-value': 'vinculados',
  'expediente:checkBoxOtrasActuacionesId': 'on',
  'javax.faces.source': 'expediente:j_idt349',
  'javax.faces.partial.execute': 'expediente:j_idt349 @component',
  'javax.faces.partial.render': '@component',
  'org.richfaces.ajax.component': 'expediente:j_idt349',
  'expediente:j_idt349': 'expediente:j_idt349',
  rfExt: 'null',
  'AJAX:EVENTS_COUNT': '1',
  'javax.faces.partial.ajax': 'true'
});

export const getPjnVinculatedFilesPagesRequestData = ({ response, pageId, viewState }) => ({
  ...getPjnVinculatedFilesRequestData({ response: response.data }),
  'javax.faces.source': pageId,
  'javax.faces.partial.event': 'click',
  'javax.faces.partial.execute': `${pageId} @component`,
  'org.richfaces.ajax.component': pageId,
  [pageId]: pageId,
  'javax.faces.ViewState': viewState
});
