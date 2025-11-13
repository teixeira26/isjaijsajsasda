import i18next from 'i18next';

import { EVIDENCES_TYPE } from '#constants/pjn/evidences';
import {
  EXPERT_EVIDENCE_STATE_OPTIONS,
  EXTRA_EVIDENCE_STATE_OPTIONS,
  INFORMATIVE_EVIDENCE_STATE_OPTIONS
} from '#constants/SelectOptions/fileState';

const I18N_RESOURCE_STEPS = 'EvidenceUploadSteps';

export const STEPS_IDS = {
  EVIDENCE_TYPE: 'evidenceType',
  GENERAL_DATA: 'generalData',
  PARTICULAR_DATA: 'particularData',
  EXPERT_REPORT: 'expertReport',
  EXPERTISE_OBJECTION: 'expertiseObjection',
  ADD_ATTACHMENT: 'addAttachment',
  ADD_DIGITAL_DOCUMENT: 'addDigitalDocument',
  OBJECTION: 'objection',
  REPLY: 'reply',
  AUDIENCE_RECORD: 'audienceReport'
};

export const STEPS = [
  {
    id: STEPS_IDS.EVIDENCE_TYPE,
    title: i18next.t(`${I18N_RESOURCE_STEPS}:${STEPS_IDS.EVIDENCE_TYPE}`),
    validEvidenceType: Object.values(EVIDENCES_TYPE)
  },
  {
    id: STEPS_IDS.GENERAL_DATA,
    title: i18next.t(`${I18N_RESOURCE_STEPS}:${STEPS_IDS.GENERAL_DATA}`),
    validEvidenceType: [
      EVIDENCES_TYPE.DOCUMENTARY,
      EVIDENCES_TYPE.EXPERT,
      EVIDENCES_TYPE.INFORMATIVE,
      EVIDENCES_TYPE.OTHER
    ]
  },
  {
    id: STEPS_IDS.PARTICULAR_DATA,
    title: i18next.t(`${I18N_RESOURCE_STEPS}:${STEPS_IDS.PARTICULAR_DATA}`),
    validEvidenceType: Object.values(EVIDENCES_TYPE)
  },
  {
    id: STEPS_IDS.ADD_ATTACHMENT,
    title: i18next.t(`${I18N_RESOURCE_STEPS}:${STEPS_IDS.ADD_ATTACHMENT}`),
    validEvidenceType: [EVIDENCES_TYPE.DOCUMENTARY, EVIDENCES_TYPE.OTHER]
  },
  {
    id: STEPS_IDS.AUDIENCE_RECORD,
    title: i18next.t(`${I18N_RESOURCE_STEPS}:${STEPS_IDS.AUDIENCE_RECORD}`),
    validEvidenceType: [EVIDENCES_TYPE.TESTIMONY]
  },
  {
    id: STEPS_IDS.EXPERT_REPORT,
    title: i18next.t(`${I18N_RESOURCE_STEPS}:${STEPS_IDS.EXPERT_REPORT}`),
    validEvidenceType: [EVIDENCES_TYPE.EXPERT]
  },
  {
    id: STEPS_IDS.EXPERTISE_OBJECTION,
    title: i18next.t(`${I18N_RESOURCE_STEPS}:${STEPS_IDS.EXPERTISE_OBJECTION}`),
    validEvidenceType: [EVIDENCES_TYPE.EXPERT]
  },
  {
    id: STEPS_IDS.OBJECTION,
    title: i18next.t(`${I18N_RESOURCE_STEPS}:${STEPS_IDS.OBJECTION}`),
    validEvidenceType: [EVIDENCES_TYPE.INFORMATIVE]
  },
  {
    id: STEPS_IDS.REPLY,
    title: i18next.t(`${I18N_RESOURCE_STEPS}:${STEPS_IDS.REPLY}`),
    validEvidenceType: [EVIDENCES_TYPE.INFORMATIVE]
  },
  {
    id: STEPS_IDS.ADD_DIGITAL_DOCUMENT,
    title: i18next.t(`${I18N_RESOURCE_STEPS}:${STEPS_IDS.ADD_DIGITAL_DOCUMENT}`),
    validEvidenceType: [EVIDENCES_TYPE.TESTIMONY]
  }
];

export const BUTTONS_IDS = {
  CANCEL: 'cancel',
  PREVIOUS: 'previous',
  NEXT: 'next',
  FINISH: 'finish'
};

export const FILE_STATE_OPTIONS = {
  [EVIDENCES_TYPE.EXPERT]: EXPERT_EVIDENCE_STATE_OPTIONS,
  [EVIDENCES_TYPE.OTHER]: EXTRA_EVIDENCE_STATE_OPTIONS,
  [EVIDENCES_TYPE.INFORMATIVE]: INFORMATIVE_EVIDENCE_STATE_OPTIONS
};

export const STEPS_SECTION_IDS = {
  SELECT_EVIDENCE_TYPE: 'selectEvidenceType',
  GENERAL_DATA: 'generalData',
  EXPERT_EVIDENCE_DATA: 'expertEvidenceData',
  EXPERT_DATA: 'expertData',
  UPLOAD_EXPERT_EVIDENCE: 'uploadExpertEvidence',
  UPLOAD_EXPERTISE_OBJECTION: 'uploadExpertiseObjection',
  INFORMATIVE_EVIDENCE_DATA: 'informativeEvidenceData',
  UPLOAD_OBJECTION: 'uploadObjection',
  UPLOAD_RESPONSE: 'uploadResponse',
  DOCUMENTARY_EVIDENCE_DATA: 'documentaryEvidenceData',
  UPLOAD_ATTACHMENT: 'uploadAttachment',
  TESTIMONIAL_EVIDENCE_DATA: 'testimonialEvidenceData',
  UPLOAD_DIGITAL_DOCUMENT: 'uploadDigitalDocument',
  WITNESS_DATA: 'witnessesData',
  AUDIENCE_REPORT: 'audienceReport',
  ADDITIONAL_EVIDENCE_DATA: 'additionalEvidenceData'
};

export const INPUTS_IDS = {
  EVIDENCE_TYPE: 'evidenceType',
  PART: 'part',
  STATE: 'state',
  TYPE: 'type',
  POINTS: 'points',
  NAME_AND_SURNAME: 'nameAndSurname',
  EMAIL: 'email',
  CONTACT_NUMBER: 'contactNumber',
  FREE_FIELD: 'freeField',
  ADDRESSEE: 'addressee',
  ORDER: 'order',
  DETAIL: 'detail',
  DATE: 'date',
  TIME: 'time',
  ADDRESS: 'address',
  OFFICE: 'office',
  DILIGENCE_STATUS: 'diligenceStatus',
  AUDIENCE_LINK: 'audienceLink',
  CALL_NUMBER: 'callNumber'
};
