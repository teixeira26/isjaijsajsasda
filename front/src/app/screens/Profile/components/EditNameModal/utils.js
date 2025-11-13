import i18next from 'i18next';

import MappingFormInput from '#components/MappingFormInput';
import { getError } from '#components/MappingFormInput/utils';
import { requiredValidation } from '#utils/validations';
import StyledButton from '#components/StyledButton';

import { NAME_IDS } from './constants';
import styles from './styles.module.scss';

export const getDefaultValues = user => () => ({
  name: user?.name,
  surname: user?.surname
});

const nameField = (errors, id) => ({
  name: id,
  Component: MappingFormInput,
  label: i18next.t(`Profile:${id}`),
  validation: requiredValidation(i18next.t('Profile:requiredField')),
  showError: !!getError(errors, id),
  className: styles.nameField,
  labelContainerClassName: styles.labelContainer
});

export const getNameFields = ({ formState: { errors } }) => [
  nameField(errors, NAME_IDS.NAME),
  nameField(errors, NAME_IDS.SURNAME)
];

export const getSubmitButton = loading => () =>
  [
    {
      key: 'changeName',
      Component: StyledButton,
      type: 'submit',
      className: '!w-full mt-6',
      loading,
      children: i18next.t('Profile:changeName')
    }
  ];
