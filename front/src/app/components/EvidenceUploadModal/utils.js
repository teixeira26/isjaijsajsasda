import i18next from 'i18next';

import { BUTTON_INTENTS } from '../StyledButton/constants';

import { omitKeys } from '#utils/object';
import legalCaseActions from '#redux/LegalCases/actions';
import { MODAL_MODE } from '#constants/modal';
import { EVIDENCE_TABLES_OPTIONS } from '#constants/SelectOptions/evidenceTables';

import AddAttachment from './components/AddAttachment';
import { STEPS, BUTTONS_IDS } from './constants';
import { mapEvidence } from './mappers';

export const I18N_BUTTONS_RESOURCE = 'EvidenceUploadButtons';
const I18N_RESOURCE_TITLE = 'EvidenceUploadSubtitle';
const I18N_RESOURCE_INPUTS = 'Inputs';

export const getSteps = evidenceType => STEPS.filter(step => step?.validEvidenceType?.includes(evidenceType));

export const getStepId = (index, steps) => steps[index]?.id;

export const getFirtsStepId = steps => getStepId(0, steps);

const stepInputsDataCompleter = inputs =>
  inputs.map(({ key, ...inputProps }) => ({
    ...inputProps,
    key,
    name: key,
    label: i18next.t(`${I18N_RESOURCE_INPUTS}:${key}.label`),
    placeholder: i18next.t(`${I18N_RESOURCE_INPUTS}:${key}.placeholder`)
  }));

export const stepsDataCompleter = steps =>
  steps.map(({ key, components, ...stepProps }) => ({
    ...stepProps,
    key,
    title: i18next.t(`${I18N_RESOURCE_TITLE}:${key}`),
    components: stepInputsDataCompleter(components)
  }));

export const getAddAttachmentStepComponent = ({ key, name, isDigitalDocument, getRequestParamsQuery }) => [
  {
    key,
    description: i18next.t(
      `${I18N_RESOURCE_TITLE}:${
        isDigitalDocument ? 'addDigitalDocumentDescription' : 'addAttachmentDescription'
      }`
    ),
    components: [
      {
        Component: AddAttachment,
        key: name,
        isDigitalDocument,
        getRequestParamsQuery
      }
    ]
  }
];

export const getButtons = ({ isLastStep, hidePreviousButton, onClickNext, onClickPrevious, disabled }) => [
  {
    key: BUTTONS_IDS.PREVIOUS,
    stylized: true,
    intent: BUTTON_INTENTS.SECONDARY,
    buttonChildren: i18next.t(`${I18N_BUTTONS_RESOURCE}:${BUTTONS_IDS.PREVIOUS}`),
    hide: hidePreviousButton,
    onClick: onClickPrevious,
    disabled
  },
  {
    key: BUTTONS_IDS.NEXT,
    type: 'button',
    stylized: true,
    className: 'ml-6',
    buttonChildren: i18next.t(
      `${I18N_BUTTONS_RESOURCE}:${isLastStep ? BUTTONS_IDS.FINISH : BUTTONS_IDS.NEXT}`
    ),
    onClick: onClickNext,
    disabled
  }
];

export const getSelectOption = (value, options) =>
  options?.find(({ value: optionValue }) => optionValue === value);

export const getActionAndDefaultValues = ({
  mode = MODAL_MODE.CREATE,
  evidence,
  tableEvidenceType,
  currentUser,
  currentWorkspace
}) =>
  ({
    [MODAL_MODE.CREATE]: {
      action: data => legalCaseActions.uploadEvidence(data, currentUser, currentWorkspace),
      defaultValues: { evidenceType: getSelectOption(tableEvidenceType, EVIDENCE_TABLES_OPTIONS) }
    },
    [MODAL_MODE.EDIT]: {
      action: data =>
        legalCaseActions.updateEvidence({
          evidenceId: evidence.id,
          ...data
        }),
      defaultValues: evidence && mapEvidence(omitKeys(evidence, ['id']))
    }
  }[mode]);
