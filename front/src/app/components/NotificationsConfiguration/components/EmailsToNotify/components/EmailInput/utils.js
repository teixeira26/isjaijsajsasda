import i18next from 'i18next';

import { ReactComponent as Edit } from '#assets/edit.svg';
import { ReactComponent as Delete } from '#assets/delete.svg';
import { ReactComponent as Save } from '#assets/save.svg';
import { ReactComponent as Close } from '#assets/close.svg';
import { defaultFunction } from '#utils/functions';
import { isRepeated } from '#utils/array';
import { EMAIL_REGEX } from '#constants/regex';

import { BUTTONS_IDS } from './constants';

const I18N_RESOURCE = 'Buttons';

export const buttonsCompleter = (buttons = []) =>
  buttons.map(({ id, ...props }) => ({
    ...props,
    id,
    label: i18next.t(`${I18N_RESOURCE}:${id}`)
  }));

export const getButtons = ({ onEdit = defaultFunction, onDelete = defaultFunction }) => [
  {
    id: BUTTONS_IDS.EDIT,
    Icon: Edit,
    onClick: onEdit
  },
  {
    id: BUTTONS_IDS.DELETE,
    Icon: Delete,
    onClick: onDelete
  }
];

export const getOnEditButtons = ({ onSave = defaultFunction, onCancel = defaultFunction }) => [
  {
    id: BUTTONS_IDS.SAVE,
    Icon: Save,
    onClick: onSave
  },
  {
    id: BUTTONS_IDS.CANCEL,
    Icon: Close,
    onClick: onCancel
  }
];

export const getValidations = getEmails => ({
  pattern: {
    value: EMAIL_REGEX,
    message: i18next.t('FormErrorMessage:email.invalid')
  },
  validate: {
    repeated: value => !isRepeated(value, getEmails()) || i18next.t('FormErrorMessage:email.repeated')
  }
});
