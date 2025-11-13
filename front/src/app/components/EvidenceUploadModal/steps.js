/* eslint-disable max-lines */
import i18next from 'i18next';
import { format } from 'date-fns';

import { ReactComponent as Calendar } from '#assets/calendar.svg';
import { ReactComponent as Clock } from '#assets/clock.svg';
import MappingFormInput from '#components/MappingFormInput';
import { MODE } from '#components/DatePicker/constants';
import InputWithOptions from '#components/InputWithOptions';
import DatePicker from '#components/DatePicker';
import TimeInput from '#components/TimeInput';
import { timeToString } from '#components/TimeInput/utils';
import Select from '#components/Select';
import { TYPE as SELECT_TYPE } from '#components/Select/constants';
import TextArea from '#components/TextArea';
import { emailPatternValidation, requiredValidationWithMessage } from '#utils/validations';
import { identity } from '#utils/functions';
import { CALL_NUMBER_OPTIONS } from '#constants/SelectOptions/callNumber';
import { DILIGENCE_STATUS_OPTIONS } from '#constants/SelectOptions/diligenceStatus';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';
import { EVIDENCE_TABLES_OPTIONS } from '#constants/SelectOptions/evidenceTables';

import { FILE_STATE_OPTIONS, STEPS_IDS, STEPS_SECTION_IDS, INPUTS_IDS } from './constants';
import styles from './styles.module.scss';
import InputWrapper from './components/InputWrapper';
import { getAddAttachmentStepComponent } from './utils';
import { getRequestParamsDigital } from './components/ActionsTable/utils';

export const SELECT_GENERAL_PROPS = {
  Wrapper: InputWrapper,
  Component: Select,
  type: SELECT_TYPE.SINGLE_OPTION,
  selectClassName: styles.selectContainer,
  optionsContainerClassName: styles.smallInput,
  showError: false,
  optionToValue: identity,
  mapValueToOption: identity
};

export const INPUT_GENERAL_PROPS = {
  Component: MappingFormInput
};

export const TEXT_AREA_GENERAL_PROPS = {
  Wrapper: InputWrapper,
  Component: TextArea
};

export const DATE_INPUT_PROPS = {
  Wrapper: InputWrapper,
  modifySetValue: true,
  Component: InputWithOptions,
  OptionsComponent: DatePicker,
  optionsTitle: i18next.t('InputWithOptions:audienceDate.title'),
  optionsLabel: i18next.t('InputWithOptions:audienceDate.label'),
  Icon: Calendar,
  innerContainerClassName: styles.innerContainer,
  inputValueMapper: value => format(new Date(value), 'dd/MM/yyyy'),
  optionsProps: { mode: MODE.SINGLE }
};

export const TIME_INPUT_PROPS = {
  Wrapper: InputWrapper,
  modifySetValue: true,
  Component: InputWithOptions,
  OptionsComponent: TimeInput,
  optionsTitle: i18next.t('InputWithOptions:audienceTime.title'),
  optionsLabel: i18next.t('InputWithOptions:audienceTime.label'),
  Icon: Clock,
  inputValueMapper: value => `${timeToString(value)}hs`
};

export const GET_STEP_EVIDENCE_TYPE = [
  {
    key: STEPS_SECTION_IDS.SELECT_EVIDENCE_TYPE,
    components: [
      {
        ...SELECT_GENERAL_PROPS,
        key: INPUTS_IDS.EVIDENCE_TYPE,
        options: EVIDENCE_TABLES_OPTIONS,
        translationKey: 'EvidenceTables'
      }
    ]
  }
];

export const getStepGeneralData = ({ evidenceType, participants }) => [
  {
    key: STEPS_SECTION_IDS.GENERAL_DATA,
    containerClassName: styles.generalDataContainer,
    components: [
      {
        ...SELECT_GENERAL_PROPS,
        key: INPUTS_IDS.PART,
        options: participants,
        searchable: true
      },
      {
        ...SELECT_GENERAL_PROPS,
        key: INPUTS_IDS.STATE,
        options: FILE_STATE_OPTIONS?.[evidenceType],
        hide: !FILE_STATE_OPTIONS?.[evidenceType]
      }
    ]
  }
];

export const getStepParticularData = ({ participants }) => [
  {
    key: STEPS_SECTION_IDS.EXPERT_EVIDENCE_DATA,
    validEvidenceType: [EVIDENCES_TYPE.EXPERT],
    components: [
      {
        ...INPUT_GENERAL_PROPS,
        key: INPUTS_IDS.TYPE,
        className: styles.smallInput
      },
      {
        ...TEXT_AREA_GENERAL_PROPS,
        key: INPUTS_IDS.POINTS
      }
    ]
  },
  {
    key: STEPS_SECTION_IDS.EXPERT_DATA,
    containerClassName: styles.expertDataContainer,
    validEvidenceType: [EVIDENCES_TYPE.EXPERT],
    components: [
      {
        ...INPUT_GENERAL_PROPS,
        key: INPUTS_IDS.NAME_AND_SURNAME,
        className: styles.nameAndSurname
      },
      {
        ...INPUT_GENERAL_PROPS,
        key: INPUTS_IDS.EMAIL,
        type: 'email',
        validation: emailPatternValidation,
        className: styles.email
      },
      {
        ...INPUT_GENERAL_PROPS,
        type: 'number',
        key: INPUTS_IDS.CONTACT_NUMBER,
        className: styles.contactNumber
      },
      {
        ...TEXT_AREA_GENERAL_PROPS,
        key: INPUTS_IDS.FREE_FIELD,
        containerClassName: styles.freeField
      }
    ]
  },
  {
    key: STEPS_SECTION_IDS.INFORMATIVE_EVIDENCE_DATA,
    validEvidenceType: [EVIDENCES_TYPE.INFORMATIVE],
    components: [
      {
        ...INPUT_GENERAL_PROPS,
        key: INPUTS_IDS.ADDRESSEE,
        className: styles.smallInput
      },
      {
        ...TEXT_AREA_GENERAL_PROPS,
        key: INPUTS_IDS.ORDER
      }
    ]
  },
  {
    key: STEPS_SECTION_IDS.DOCUMENTARY_EVIDENCE_DATA,
    validEvidenceType: [EVIDENCES_TYPE.DOCUMENTARY],
    components: [
      {
        ...TEXT_AREA_GENERAL_PROPS,
        key: INPUTS_IDS.DETAIL
      }
    ]
  },
  {
    key: STEPS_SECTION_IDS.ADDITIONAL_EVIDENCE_DATA,
    containerClassName: styles.informativeDataContainer,
    validEvidenceType: [EVIDENCES_TYPE.OTHER],
    components: [
      {
        ...INPUT_GENERAL_PROPS,
        key: INPUTS_IDS.TYPE,
        className: styles.smallInput
      },
      {
        ...TEXT_AREA_GENERAL_PROPS,
        key: INPUTS_IDS.DETAIL
      }
    ]
  },
  {
    key: STEPS_SECTION_IDS.TESTIMONIAL_EVIDENCE_DATA,
    containerClassName: styles.testimonyDataContainer,
    validEvidenceType: [EVIDENCES_TYPE.TESTIMONY],
    components: [
      {
        ...DATE_INPUT_PROPS,
        key: INPUTS_IDS.DATE,
        inputClass: styles.smallInput,
        validation: requiredValidationWithMessage
      },
      {
        ...TIME_INPUT_PROPS,
        key: INPUTS_IDS.TIME,
        inputClass: styles.smallInput
      },
      {
        ...INPUT_GENERAL_PROPS,
        key: INPUTS_IDS.AUDIENCE_LINK,
        className: styles.smallInput
      },
      {
        ...SELECT_GENERAL_PROPS,
        key: INPUTS_IDS.CALL_NUMBER,
        options: CALL_NUMBER_OPTIONS,
        className: styles.smallInput
      }
    ]
  },
  {
    key: STEPS_SECTION_IDS.WITNESS_DATA,
    validEvidenceType: [EVIDENCES_TYPE.TESTIMONY],
    isDinamic: true,
    name: STEPS_SECTION_IDS.WITNESS_DATA,
    addFieldsLabel: i18next.t('EvidenceUploadButtons:addWitnesses'),
    containerClassName: styles.witnessDataContainer,
    components: [
      {
        ...INPUT_GENERAL_PROPS,
        key: INPUTS_IDS.NAME_AND_SURNAME,
        className: styles.smallInput
      },
      {
        ...SELECT_GENERAL_PROPS,
        key: INPUTS_IDS.PART,
        options: participants,
        searchable: true,
        className: styles.smallInput
      },
      {
        ...INPUT_GENERAL_PROPS,
        key: INPUTS_IDS.ADDRESS
      },
      {
        ...INPUT_GENERAL_PROPS,
        key: INPUTS_IDS.OFFICE
      },
      {
        ...SELECT_GENERAL_PROPS,
        key: INPUTS_IDS.DILIGENCE_STATUS,
        options: DILIGENCE_STATUS_OPTIONS,
        className: styles.smallInput
      }
    ]
  }
];

const EXPERT_REPORT = getAddAttachmentStepComponent({
  key: STEPS_SECTION_IDS.UPLOAD_EXPERT_EVIDENCE,
  name: 'pdfUrl'
});

const EXPERTISE_OBJECTION = getAddAttachmentStepComponent({
  key: STEPS_SECTION_IDS.UPLOAD_EXPERTISE_OBJECTION,
  name: 'expertiseObjection'
});

const OBJECTION = getAddAttachmentStepComponent({
  key: STEPS_SECTION_IDS.UPLOAD_OBJECTION,
  name: 'bodyPdfUrl'
});

const REPLY = getAddAttachmentStepComponent({
  key: STEPS_SECTION_IDS.UPLOAD_RESPONSE,
  name: 'pdfUrl'
});

const ADD_ATTACHMENT = getAddAttachmentStepComponent({
  key: STEPS_SECTION_IDS.UPLOAD_ATTACHMENT,
  name: 'pdfUrl'
});

const ADD_DIGITAL_DOCUMENT = getAddAttachmentStepComponent({
  key: STEPS_SECTION_IDS.UPLOAD_DIGITAL_DOCUMENT,
  name: 'extraDocumentUrl',
  isDigitalDocument: true,
  getRequestParamsQuery: getRequestParamsDigital
});

const AUDIENCE_RECORD = getAddAttachmentStepComponent({
  key: STEPS_SECTION_IDS.AUDIENCE_REPORT,
  name: 'pdfUrl'
});

export const getStepComponents = ({ evidenceType, participants = [] }) => ({
  [STEPS_IDS.EVIDENCE_TYPE]: GET_STEP_EVIDENCE_TYPE,
  [STEPS_IDS.GENERAL_DATA]: getStepGeneralData({ evidenceType, participants }),
  [STEPS_IDS.PARTICULAR_DATA]: getStepParticularData({ participants }).filter(({ validEvidenceType }) =>
    validEvidenceType.includes(evidenceType)
  ),
  [STEPS_IDS.EXPERT_REPORT]: EXPERT_REPORT,
  [STEPS_IDS.EXPERTISE_OBJECTION]: EXPERTISE_OBJECTION,
  [STEPS_IDS.OBJECTION]: OBJECTION,
  [STEPS_IDS.REPLY]: REPLY,
  [STEPS_IDS.ADD_ATTACHMENT]: ADD_ATTACHMENT,
  [STEPS_IDS.AUDIENCE_RECORD]: AUDIENCE_RECORD,
  [STEPS_IDS.ADD_DIGITAL_DOCUMENT]: ADD_DIGITAL_DOCUMENT
});
