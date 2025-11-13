import i18next from 'i18next';

import styles from '../../styles.module.scss';
import { HEADER_IDS } from '../constants';

import EditableField from '#components/EditableField';
import { ReactComponent as Edit } from '#assets/edit.svg';
import { ReactComponent as Check } from '#assets/check.svg';
import IconButton from '#components/IconButton';
import { isValidEmailOrEmpty } from '#utils/validations';
import { isArgentinianPhoneOrEmpty } from '#models/user';

export const getTableItems = ({
  type,
  name,
  emailValue,
  onChangeEmailValue = () => null,
  contactValue,
  onChangeContactValue = () => null,
  onEdit = () => null,
  isEditing,
  emailError,
  contactError
}) => [
  {
    id: HEADER_IDS.TYPE,
    child: type,
    className: styles.field
  },
  {
    id: HEADER_IDS.NAME,
    child: name,
    className: styles.field
  },
  {
    id: HEADER_IDS.EMAIL,
    Component: EditableField,
    containerClassName: '!w-full',
    inputClassName: styles.editableField,
    value: emailValue,
    isEditing,
    textClassName: styles.editableFieldText,
    placeholder: i18next.t('IntervenersTables:writeEmail'),
    onChange: e => onChangeEmailValue(e.target.value),
    showError: isEditing && emailError,
    errorMessage: i18next.t('IntervenersErrors:invalidEmail'),
    paddingWhenEditing: true,
    type: 'email'
  },
  {
    id: HEADER_IDS.CONTACT,
    Component: EditableField,
    inputClassName: styles.editableField,
    containerClassName: '!w-full',
    value: contactValue,
    isEditing,
    textClassName: styles.editableFieldText,
    placeholder: i18next.t('IntervenersTables:number'),
    onChange: e => onChangeContactValue(e.target.value),
    showError: isEditing && contactError,
    errorMessage: i18next.t('IntervenersErrors:invalidPhone'),
    paddingWhenEditing: true,
    type: 'number'
  },
  {
    id: HEADER_IDS.EDIT,
    Component: IconButton,
    label: isEditing ? i18next.t('Buttons:save') : i18next.t('Buttons:edit'),
    child: isEditing ? <Check className={styles.icon} /> : <Edit className={styles.icon} />,
    onClick: onEdit
  }
];

export const onChangeEmail = (value, setEmailValue, setEmailError) => {
  setEmailValue(value);
  if (isValidEmailOrEmpty(value)) {
    setEmailError(false);
  } else {
    setEmailError(true);
  }
};

export const onChangeContact = (value, setContactValue, setContactError) => {
  setContactValue(value);
  if (isArgentinianPhoneOrEmpty(value)) {
    setContactError(false);
  } else {
    setContactError(true);
  }
};
