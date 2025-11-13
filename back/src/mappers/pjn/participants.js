import { getViewState } from '#interactors/pjn/pjn.js';
import {
  PARTICIPANT_CHILD_ROW_NAME_REGEX,
  PARTICIPANT_CHILD_ROW_TYPE_REGEX
} from '#regex/pjn/participants.js';
import { idsAreEqual } from '#utils/mongoose.js';
import { getMatchedString } from '#utils/regex.js';
import { getInnerHTML } from '#utils/scraping.js';

export const getPjnParticipantsRequestData = ({ response }) => ({
  expediente: 'expediente',
  'expediente:j_idt90:j_idt96': 'expediente:j_idt90:j_idt96',
  'javax.faces.ViewState': getViewState(response),
  'expediente:j_idt90:j_idt91_collapsed': 'false',
  'expediente:expedienteTab-value': 'intervinientes',
  'expediente:checkBoxOtrasActuacionesId': 'on',
  'javax.faces.source': 'expediente:j_idt271',
  'javax.faces.partial.execute': 'expediente:j_idt271 @component',
  'javax.faces.partial.render': '@component',
  'org.richfaces.ajax.component': 'expediente:j_idt271',
  'expediente:j_idt271': 'expediente:j_idt271',
  rfExt: 'null',
  'AJAX:EVENTS_COUNT': '1',
  'javax.faces.partial.ajax': 'true'
});

// eslint-disable-next-line id-length
export const getPjnParticipantsPagesRequestData = ({ response, rowsIdsFields, pageId, viewState }) => {
  // eslint-disable-next-line no-unused-vars
  const { 'expediente:j_idt271': _, ...generalData } = getPjnParticipantsRequestData({
    response
  });

  return {
    ...generalData,
    ...rowsIdsFields,
    'javax.faces.source': pageId,
    'javax.faces.partial.event': 'click',
    'javax.faces.partial.execute': `${pageId} @component`,
    'org.richfaces.ajax.component': pageId,
    [pageId]: pageId,
    'javax.faces.ViewState': viewState
  };
};

export const getChildrenRowFields = participantRow => {
  const childrenType = getMatchedString(getInnerHTML(participantRow), PARTICIPANT_CHILD_ROW_TYPE_REGEX);
  const childrenName = getMatchedString(getInnerHTML(participantRow), PARTICIPANT_CHILD_ROW_NAME_REGEX);
  return { type: childrenType, name: childrenName };
};

export const getParentRowFields = parentRowFields => ({
  type: parentRowFields[0],
  name: parentRowFields[1],
  isParentRow: true
});

export const mapPjnParticipants =
  workspace =>
  ({ type, name, emails, contacts, parentRow, id }) => ({
    type,
    name,
    email: emails?.find(email => idsAreEqual(email.workspace, workspace))?.email,
    contact: contacts?.find(contact => idsAreEqual(contact.workspace, workspace))?.contact,
    parentRow,
    id
  });

export const mapPjnExperts = ({ profession, name, emails, contacts, id }, { workspace }) => ({
  profession,
  name,
  email: emails?.find(email => idsAreEqual(email.workspace, workspace))?.email,
  contact: contacts?.find(contact => idsAreEqual(contact.workspace, workspace))?.contact,
  id
});

export const mapPjnProsecutors = ({ prosecution, prosecutor, fiscalia, name, iej, id }) => ({ 
  prosecution: prosecution || fiscalia, 
  prosecutor: prosecutor || name,
  iej,
  id
});
