import { FIELDS } from '../constants';

export const getOptions = ({ legalActions, legalCases, getValues, disabled }) => [
  {
    id: FIELDS.LEGAL_CASE,
    name: FIELDS.LEGAL_CASE,
    defaultValue: getValues(FIELDS.LEGAL_CASE),
    options: legalCases,
    disabled,
    tooltipClassName: '!bottom-24'
  },
  {
    id: FIELDS.LEGAL_ACTION,
    name: FIELDS.LEGAL_ACTION,
    options: legalActions,
    showError: false,
    disabled: !getValues(FIELDS.LEGAL_CASE),
    tooltipClassName: '!bottom-16'
  }
];
