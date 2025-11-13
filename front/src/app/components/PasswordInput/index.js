import i18next from 'i18next';

import MappingFormInput from '../MappingFormInput';
import ShowPassword from '../ShowPassword';

import { ReactComponent as Lock } from '#assets/lock.svg';
import { useToggle } from '#hooks/useToggle';

function PasswordInput({ ...inputProps }) {
  const [showPassword, togglePassword] = useToggle();

  return (
    <MappingFormInput
      className="relative flex w-full flex-col"
      leftInputIcon={Lock}
      labelClassName="hidden"
      type={showPassword ? 'text' : 'password'}
      insideInputChildClassName="flex flex-row justify-center items-center absolute inset-0 left-auto px-4"
      hasRightIcon
      insideInputChild={() => <ShowPassword seePassword={showPassword} togglePassword={togglePassword} />}
      label={i18next.t('Inputs:password.label')}
      placeholder={i18next.t('Inputs:password.placeholder')}
      showIcon={false}
      {...inputProps}
    />
  );
}

export default PasswordInput;
