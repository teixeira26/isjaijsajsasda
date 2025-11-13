import { useMount } from '#hooks/useMount';

export const useFormCheckInput = ({ name, formProps, defaultValue }) => {
  const { register, setValue, watch } = formProps;
  const isActive = watch(name) || defaultValue;
  const setIsActive = () => setValue(name, !isActive);

  useMount(() => {
    register(name);
  });

  return {
    isActive,
    setIsActive,
    setValue: setIsActive
  };
};
