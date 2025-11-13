export const getPJNFileNotesRequestData = ({ tableId, viewState }) => ({
  expediente: 'expediente',
  'expediente:j_idt90:j_idt96': 'expediente:j_idt90:j_idt96',
  'javax.faces.ViewState': viewState,
  'expediente:j_idt90:j_idt91_collapsed': 'false',
  'expediente:expedienteTab-value': 'actuaciones',
  'expediente:checkBoxOtrasActuacionesId': 'on',
  'javax.faces.source': tableId,
  'javax.faces.partial.event': 'click',
  'javax.faces.partial.execute': `${tableId} @component`,
  'javax.faces.partial.render': '@component',
  'org.richfaces.ajax.component': tableId,
  [tableId]: tableId,
  rfExt: 'null',
  'AJAX:EVENTS_COUNT': '1',
  'javax.faces.partial.ajax': 'true'
});
