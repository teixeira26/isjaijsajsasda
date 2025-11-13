import cn from 'classnames';
import i18next from 'i18next';
import { addMinutes } from '@Zerf-dev/utils';

import { BUTTON_INTENTS } from '../StyledButton/constants';

import Select from '#components/Select';
import { TYPE } from '#components/Select/constants';
import InputWrapper from '#components/EvidenceUploadModal/components/InputWrapper';
import MappingFormInput from '#components/MappingFormInput';
import { requiredValidationWithMessage } from '#utils/validations';
import { currentDate, roundHour, isSameDateAndTime, mapDate } from '#utils/date';
import { defaultFunction } from '#utils/functions';
import eventActions from '#redux/Events/actions';
import { EVENT_TYPE } from '#constants/event';
import { MODAL_MODE } from '#constants/modal';

import { BUTTONS_IDS, EVENT_TYPE_OPTIONS, REMINDER_OPTIONS, FIELDS } from './constants';
import styles from './styles.module.scss';
import ConditionalInput from './components/ConditionalInput';
import DateInput from './components/DateInput';
import { MINUTES_INTERVAL } from './components/DateInput/constants';
import { mapEventData } from './mappers';

export const legalCasesToOption = legalCase => {
  const number = legalCase?.number || legalCase?.caseType.typeFields?.number;
  const cover = legalCase?.cover || legalCase?.caseType.typeFields?.cover;
  return {
    key: legalCase?.id,
    label: `[${number}] ${cover}`,
    value: legalCase
  };
};

export const legalActionToOption = legalAction => ({
  label: `[${mapDate(legalAction?.loadDate)}] ${legalAction?.description}`,
  value: legalAction
});
const eventTypeClassName = value =>
  cn(styles?.[value], {
    [styles.selectedOption]: !!value
  });

const identity = value => value;

export const getComponents = ({ getValues, legalCases, legalActions }) => [
  {
    id: FIELDS.EVENT_TITLE,
    Input: MappingFormInput,
    name: FIELDS.EVENT_TITLE,
    label: i18next.t(`EventInputs:${FIELDS.EVENT_TITLE}.label`),
    placeholder: i18next.t(`EventInputs:${FIELDS.EVENT_TITLE}.placeholder`),
    validation: requiredValidationWithMessage,
    withCheck: true
  },
  {
    id: FIELDS.EVENT_TYPE,
    Input: InputWrapper,
    Component: Select,
    type: TYPE.SINGLE_OPTION,
    name: FIELDS.EVENT_TYPE,
    label: i18next.t(`EventInputs:${FIELDS.EVENT_TYPE}.label`),
    placeholder: i18next.t(`EventInputs:${FIELDS.EVENT_TYPE}.placeholder`),
    options: EVENT_TYPE_OPTIONS,
    className: styles.select,
    valueClassName: eventTypeClassName(getValues(FIELDS.EVENT_TYPE)?.value),
    optionClassName: styles.option,
    validation: requiredValidationWithMessage,
    optionToValue: identity,
    mapValueToOption: identity
  },
  {
    id: FIELDS.REMINDER,
    Input: InputWrapper,
    Component: Select,
    type: TYPE.SINGLE_OPTION,
    name: FIELDS.REMINDER,
    label: i18next.t(`EventInputs:${FIELDS.REMINDER}.label`),
    placeholder: i18next.t(`EventInputs:${FIELDS.REMINDER}.placeholder`),
    options: REMINDER_OPTIONS,
    className: styles.select,
    optionToValue: identity,
    mapValueToOption: identity
  },
  {
    id: FIELDS.AUDIENCE_LINK,
    Input: MappingFormInput,
    name: FIELDS.AUDIENCE_LINK,
    label: i18next.t(`EventInputs:${FIELDS.AUDIENCE_LINK}.label`),
    placeholder: i18next.t(`EventInputs:${FIELDS.AUDIENCE_LINK}.placeholder`),
    hide: getValues(FIELDS.EVENT_TYPE)?.value !== EVENT_TYPE.AUDIENCE
  },
  {
    id: FIELDS.EVENT_DATE,
    Input: InputWrapper,
    Component: DateInput,
    name: FIELDS.EVENT_DATE
  },
  {
    id: FIELDS.LEGAL_CASE,
    Input: InputWrapper,
    Component: Select,
    type: TYPE.SINGLE_OPTION,
    name: FIELDS.LEGAL_CASE,
    label: i18next.t(`EventInputs:${FIELDS.LEGAL_CASE}.label`),
    subLabel: i18next.t(`EventInputs:${FIELDS.LEGAL_CASE}.subLabel`),
    placeholder: i18next.t(`EventInputs:${FIELDS.LEGAL_CASE}.placeholder`),
    searchPlaceHolder: i18next.t(`EventInputs:${FIELDS.LEGAL_CASE}.searchPlaceholder`),
    subLabelClassName: styles.inputTitle,
    options: legalCases,
    searchable: true,
    validation: requiredValidationWithMessage,
    optionToValue: identity,
    mapValueToOption: identity
  },
  {
    id: FIELDS.LEGAL_ACTION,
    Input: ConditionalInput,
    Component: Select,
    type: TYPE.SINGLE_OPTION,
    name: FIELDS.LEGAL_ACTION,
    label: i18next.t(`EventInputs:${FIELDS.LEGAL_ACTION}.label`),
    subLabel: i18next.t(`EventInputs:${FIELDS.LEGAL_ACTION}.subLabel`),
    placeholder: i18next.t(`EventInputs:${FIELDS.LEGAL_ACTION}.placeholder`),
    searchPlaceHolder: i18next.t(`EventInputs:${FIELDS.LEGAL_ACTION}.searchPlaceholder`),
    subLabelClassName: styles.inputTitle,
    options: legalActions,
    optionsContainerClassName: styles.optionsContainer,
    searchable: true,
    condition: !!getValues(FIELDS.LEGAL_CASE) && getValues(FIELDS.LEGAL_CASE)?.value?.isImported,
    defaultRenderInput: !!getValues(FIELDS.LEGAL_CASE),
    buttonLabel: i18next.t('Buttons:attachAction'),
    optionToValue: identity,
    mapValueToOption: identity
  }
];

export const getButtons = ({ onCancel = defaultFunction, onSave = defaultFunction }) => [
  {
    id: BUTTONS_IDS.CANCEL,
    buttonChildren: i18next.t(`Buttons:${BUTTONS_IDS.CANCEL}`),
    onClick: onCancel,
    type: 'button',
    stylized: true,
    intent: BUTTON_INTENTS.SECONDARY
  },
  {
    id: BUTTONS_IDS.SAVE,
    buttonChildren: i18next.t(`Buttons:${BUTTONS_IDS.SAVE}`),
    onClick: onSave,
    type: 'button',
    stylized: true
  }
];

export const getDefaultValues = () => ({
  [FIELDS.EVENT_TITLE]: '',
  [FIELDS.EVENT_DATE]: {
    date: currentDate(),
    start: roundHour(currentDate()),
    end: addMinutes(roundHour(currentDate()), MINUTES_INTERVAL)
  }
});

export const getEventTypeOption = value =>
  EVENT_TYPE_OPTIONS.find(({ value: optionValue }) => optionValue === value);

export const getReminderOption = (startDate, reminder) =>
  REMINDER_OPTIONS.find(({ value }) => isSameDateAndTime(value(startDate), reminder));

export const getActionAndDefaultValues = ({ mode = MODAL_MODE.CREATE, event }) =>
  ({
    [MODAL_MODE.CREATE]: {
      action: eventActions.uploadEvent,
      defultValues: getDefaultValues()
    },
    [MODAL_MODE.EDIT]: {
      action: data => eventActions.editEvent({ id: event?.id, ...data }),
      defultValues: event && mapEventData(event)
    }
  }[mode]);
