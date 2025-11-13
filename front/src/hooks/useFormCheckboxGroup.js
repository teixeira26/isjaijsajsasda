import { useWatch } from 'react-hook-form';

import { useMount } from '#hooks/useMount';

export const useFormCheckboxGroup = ({
  name,
  validation,
  formProps,
  defaultValue,
  onChange,
  setDefaultValue
}) => {
  const { register, setValue, getValues, control } = formProps;
  const currentValues = useWatch({ control, name }) || getValues?.(name);

  useMount(() => {
    register(name, validation);
    if (setDefaultValue) {
      setValue(name, defaultValue);
    }
  });

  const getSelectedValues = () => getValues(name) || defaultValue || [];

  const areChecked = (values, aDefaultValue) =>
    values.every(value => (currentValues || aDefaultValue || []).includes(value));

  const append = values => [...getSelectedValues(), ...values];

  const remove = values => getSelectedValues().filter(value => !values.includes(value));

  const unchecked = values => values.filter(value => !getSelectedValues().includes(value));

  const handleChange = values => {
    setValue(name, areChecked(values, defaultValue) ? remove(values) : append(unchecked(values)));
    onChange?.();
  };

  return {
    areChecked,
    handleChange
  };
};
