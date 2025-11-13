import { func, shape, string } from 'prop-types';
import i18next from 'i18next';

import Select from '#components/Select';
import { TYPE } from '#components/Select/constants';
import MappingFormInput from '#components/MappingFormInput';
import { emailPatternValidation } from '#utils/validations';
import { INPUT_EMAIL } from '#models/workspace';

import { useMultipleRoleEmailInput } from './hooks';
import EmailsWithRole from './components/EmailsWithRole';

function MultipleRoleEmailInput({
  name,
  watch,
  register,
  setValue,
  setError,
  formState,
  control,
  setSubmitText,
  validation,
  onEnterValidation,
  clearErrors
}) {
  const { options, setRole, onEnter, removeEmail, emails } = useMultipleRoleEmailInput({
    register,
    setValue,
    name,
    watch,
    setSubmitText,
    onEnterValidation,
    setError
  });

  return (
    <div className="flex w-full flex-col gap-6">
      <Select
        type={TYPE.SINGLE_OPTION}
        defaultValue={options[0]}
        options={options}
        onSelect={setRole}
        label={i18next.t('LawyerOnboarding:role')}
        showError={false}
      />
      <MappingFormInput
        name={INPUT_EMAIL}
        validation={validation || emailPatternValidation}
        register={register}
        watch={watch}
        control={control}
        formState={formState}
        onKeyDown={onEnter}
        errorLabel={i18next.t('LawyerOnboarding:pressEnterToAddEmail')}
        label={i18next.t('LawyerOnboarding:inviteUsers')}
        placeholder={i18next.t('LawyerOnboarding:emailPlaceholder')}
        resetErrorOnChange={clearErrors}
      />
      <EmailsWithRole emails={emails} removeEmail={removeEmail} />
    </div>
  );
}

MultipleRoleEmailInput.defaultProps = {
  onEnterValidation: null,
  setSubmitText: () => null
};

MultipleRoleEmailInput.propTypes = {
  clearErrors: func,
  control: shape({}),
  formState: shape({}),
  name: string,
  register: func,
  setError: func,
  setSubmitText: func,
  setValue: func,
  validation: shape({}),
  watch: func,
  onEnterValidation: func
};

export default MultipleRoleEmailInput;
