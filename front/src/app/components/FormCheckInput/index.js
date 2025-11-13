import { bool, elementType, string } from 'prop-types';

import { useFormCheckInput } from './hooks';

function FormCheckInput({ name, CustomCheckInput, defaultValue, ...formProps }) {
  const { setIsActive, setValue, isActive } = useFormCheckInput({ name, defaultValue, formProps });
  return <CustomCheckInput isActive={isActive} setIsActive={setIsActive} setValue={setValue} />;
}

FormCheckInput.propTypes = {
  CustomCheckInput: elementType.isRequired,
  defaultValue: bool,
  name: string
};

export default FormCheckInput;
