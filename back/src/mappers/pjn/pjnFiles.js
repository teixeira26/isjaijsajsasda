import { getViewState } from '#interactors/pjn/pjn.js';

export const getPjnFileDetail = ({ fileId, response }) => ({
  'tablaConsultaLista:tablaConsulta': 'tablaConsultaLista:tablaConsultaForm',
  'javax.faces.ViewState': getViewState(response),
  [fileId]: fileId
});

export const getPjnFavoriteFileDetail = ({ fileId, response }) => ({
  'j_idt166:tablaConsultaForm': 'j_idt166:tablaConsultaForm',
  'javax.faces.ViewState': getViewState(response),
  [fileId]: fileId
});
