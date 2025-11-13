import { mapLegalActionWithComments } from '#mappers/pjn/actions.js';
import { mapPjnEvidence } from '#mappers/pjn/evidences.js';
import { mapPjnNote } from '#mappers/pjn/notes.js';
import { mapPjnExperts, mapPjnParticipants, mapPjnProsecutors } from '#mappers/pjn/participants.js';
import { PjnAction } from '#models/pjn/pjnAction.js';
import { PjnEvidence } from '#models/pjn/pjnEvidence/pjnEvidence.js';
import { PjnExpert } from '#models/pjn/pjnExpert.js';
import { PjnNote } from '#models/pjn/pjnNotes.js';
import { PjnParticipant } from '#models/pjn/pjnParticipant.js';
import { PjnProsecutor } from '#models/pjn/pjnProsecutors.js';
import { FRIDAY, TUESDAY } from '#utils/date/constants.js';

export const PJN_LOGIN_PAGE =
  'https://sso.pjn.gov.ar/auth/realms/pjn/protocol/openid-connect/auth?client_id=pjn-portal&redirect_uri=https://portalpjn.pjn.gov.ar/&state=e7161b4a-d35d-4d21-9526-dd92200ba1f1&response_mode=fragment&response_type=code&scope=openid&nonce=d9cfdf96-f8d4-4b0f-8615-12bc32cc7a59';

export const PJN_FILE_ARRAY_FIELD_NAME = {
  ACTIONS: 'actions',
  PARTICIPANTS: 'participants',
  PROSECUTORS: 'prosecutors',
  EXPERTS: 'experts',
  INVOLVED_FILES: 'involvedFiles',
  EVIDENCES: 'evidences',
  NOTES: 'notes'
};

export const PJN_FILE_ARRAY_FIELD_MAPPER = {
  [PJN_FILE_ARRAY_FIELD_NAME.ACTIONS]: mapLegalActionWithComments,
  [PJN_FILE_ARRAY_FIELD_NAME.PARTICIPANTS]: mapPjnParticipants,
  [PJN_FILE_ARRAY_FIELD_NAME.PROSECUTORS]: mapPjnProsecutors,
  [PJN_FILE_ARRAY_FIELD_NAME.EXPERTS]: mapPjnExperts,
  [PJN_FILE_ARRAY_FIELD_NAME.EVIDENCES]: mapPjnEvidence,
  [PJN_FILE_ARRAY_FIELD_NAME.NOTES]: mapPjnNote
};

export const PJN_FILE_ARRAY_FIELD_MODEL = {
  [PJN_FILE_ARRAY_FIELD_NAME.ACTIONS]: PjnAction,
  [PJN_FILE_ARRAY_FIELD_NAME.PARTICIPANTS]: PjnParticipant,
  [PJN_FILE_ARRAY_FIELD_NAME.PROSECUTORS]: PjnProsecutor,
  [PJN_FILE_ARRAY_FIELD_NAME.EXPERTS]: PjnExpert,
  [PJN_FILE_ARRAY_FIELD_NAME.EVIDENCES]: PjnEvidence,
  [PJN_FILE_ARRAY_FIELD_NAME.NOTES]: PjnNote
};

export const DAYS_AVAILABLE_TO_LEAVE_NOTE = [TUESDAY, FRIDAY];
