import i18next from 'i18next';

import { exactLengthValidation, minimumValidation, requiredValidation } from '#utils/validations';
import MappingFormInput from '#components/MappingFormInput';
import { formatPublicYearInput, isPublic } from '#models/publicSearch';
import StyledButton from '#components/StyledButton';
import { BUTTON_INTENTS, BUTTON_SIZES } from '#components/StyledButton/constants';

import styles from './styles.module.scss';
import { ADD_PUBLIC_FILE_FORM_IDS } from './constants';
import JurisdictionSelect from './components/JurisdictionSelect';
import PublicFileResult from './components/PublicFileResult';
import OtherFileResult from './components/OtherFileResult';

export const getPublicImportFormFields = () => [
  {
    name: ADD_PUBLIC_FILE_FORM_IDS.NUMBER,
    Component: MappingFormInput,
    type: 'number',
    label: i18next.t('PublicFileImport:numberLabel'),
    placeholder: i18next.t('PublicFileImport:numberPlaceholder'),
    errorLabel: i18next.t('PublicFileImport:numberBiggerThanZero'),
    className: styles.numberContainer,
    labelClassName: styles.label,
    validation: {
      ...requiredValidation(i18next.t('PublicFileImport:obligatoryField')),
      ...minimumValidation(1, i18next.t('PublicFileImport:numberBiggerThanZero'))
    }
  },
  {
    Component: () => <span className={styles.separator}>/</span>
  },
  {
    name: ADD_PUBLIC_FILE_FORM_IDS.YEAR,
    Component: MappingFormInput,
    type: 'number',
    label: i18next.t('PublicFileImport:yearLabel'),
    placeholder: i18next.t('PublicFileImport:yearPlaceholder'),
    errorLabel: i18next.t('PublicFileImport:yearFourDigits'),
    className: styles.yearAndJurisdictionContainer,
    labelClassName: styles.label,
    inputLimit: 4,
    handleChange: (event, setInputValue) => setInputValue(formatPublicYearInput(event.target.value)),
    validation: {
      setValueAs: value => value && formatPublicYearInput(value),
      ...requiredValidation(i18next.t('PublicFileImport:obligatoryField')),
      ...exactLengthValidation(4, i18next.t('PublicFileImport:yearFourDigits'))
    }
  },
  {
    name: ADD_PUBLIC_FILE_FORM_IDS.JURISDICTION,
    Component: JurisdictionSelect,
    className: styles.yearAndJurisdictionContainer,
    label: i18next.t('PublicFileImport:jurisdiction'),
    placeholder: i18next.t('PublicFileImport:select'),
    selectClassName: 'h-[54px]',
    validation: requiredValidation(' ')
  }
];

export const getButtons = loading => () =>
  [
    {
      key: 'search',
      Component: StyledButton,
      size: BUTTON_SIZES.MEDIUM,
      intent: BUTTON_INTENTS.SECONDARY,
      className: 'mb-10',
      type: 'submit',
      loading,
      children: i18next.t('PublicFileImport:search')
    }
  ];

export const getResultComponent = ({ status, legalCase, topText, bottomText, icon }) => {
  const publicFileResult = () => <PublicFileResult file={legalCase} />;
  const otherFileResult = () => (
    <OtherFileResult
      topText={topText}
      bottomText={bottomText}
      icon={icon}
      containerClassName={styles.otherFileResultContainer}
    />
  );

  return isPublic(status) ? publicFileResult : otherFileResult;
};
