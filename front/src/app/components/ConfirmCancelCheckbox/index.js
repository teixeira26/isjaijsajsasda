import i18next from 'i18next';
import { bool, func, shape, string } from 'prop-types';
import cn from 'classnames';

import Checkbox from '#components/Checkbox';
import { useToggle } from '#hooks/useToggle';
import { getError } from '#components/MappingFormInput/utils';

function ConfirmCancelCheckbox({
  name,
  register,
  setValue,
  validation,
  errors,
  clearErrors,
  containerClassName,
  labelClassName,
  defaultChecked,
  ...props
}) {
  const [checked, toggleChecked] = useToggle(defaultChecked);

  const handleOnChange = () => {
    setValue(name, !checked);
    clearErrors(name);
    toggleChecked();
  };

  return (
    <Checkbox
      checked={checked}
      register={register(name, validation)}
      onChange={handleOnChange}
      containerClassName={cn('flex flex-row items-center gap-x-2', containerClassName)}
      error={getError(errors, name)}
      labelClassName={cn('font-normal text-charade text-neutral-700 leading-5', labelClassName)}
      label={i18next.t('SubscriptionCancellation:confirmCancel')}
      defaultChecked={defaultChecked}
      {...props}
    />
  );
}

ConfirmCancelCheckbox.propTypes = {
  clearErrors: func,
  containerClassName: string,
  defaultChecked: bool,
  errors: shape({}),
  labelClassName: string,
  name: string,
  register: func,
  setValue: func,
  validation: shape({})
};

export default ConfirmCancelCheckbox;
