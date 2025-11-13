import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import LocalStorage from '#services/LocalStorageService';

export const useFormWrapper = ({
  getComponents,
  getDefaultValues,
  formMode,
  errorMessage,
  shouldGetOnboardingFormValues
}) => {
  const formProps = useForm({
    defaultValues: getDefaultValues(),
    mode: formMode
  });

  const components = getComponents(formProps);

  const { reset } = formProps;

  useEffect(() => {
    reset({
      ...getDefaultValues(),
      ...(shouldGetOnboardingFormValues ? LocalStorage.getOnboardingFormValues() : {})
    });
  }, []);

  useEffect(() => {
    if (errorMessage) {
      components.forEach(({ name }, index) =>
        formProps.setError(name, {
          type: 'custom',
          message: index === components.length - 1 ? errorMessage : ' '
        })
      );
    }
  }, [errorMessage]);

  return {
    components,
    formProps
  };
};
