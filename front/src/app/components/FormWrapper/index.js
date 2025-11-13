import { bool, func, string } from 'prop-types';
import cn from 'classnames';
import { useEffect } from 'react';

import ComponentsList from '../ComponentsList';
import Button from '../Button';

import { useFormWrapper } from './hooks';
import styles from './styles.module.scss';

function FormWrapper({
  onSubmit,
  getComponents,
  getDefaultValues,
  formMode,
  insideFormUseEffect,
  containerClassName,
  formContainerClassName,
  buttonsContainerClassName,
  getButtons,
  shouldGetOnboardingFormValues,
  isForm = true,
  errorMessage
}) {
  const {
    components,
    formProps: { handleSubmit, formState, ...formProps }
  } = useFormWrapper({
    getDefaultValues,
    formMode,
    getComponents,
    errorMessage,
    shouldGetOnboardingFormValues
  });

  const FormComponent = isForm ? 'form' : 'div';

  useEffect(...insideFormUseEffect(formProps));

  return (
    <div className={cn(containerClassName, styles.appear)}>
      <FormComponent className={formContainerClassName} onSubmit={handleSubmit(onSubmit)}>
        {components.map(
          ({ name, Component, hide, ...otherProps }) =>
            !hide && (
              <Component
                key={name}
                name={name}
                formState={formState}
                errors={formState.errors}
                {...formProps}
                {...otherProps}
              />
            )
        )}
        <ComponentsList
          containerClassName={buttonsContainerClassName}
          childrens={getButtons(formProps)}
          component={Button}
        />
      </FormComponent>
    </div>
  );
}

FormWrapper.propTypes = {
  buttonsContainerClassName: string,
  containerClassName: string,
  errorMessage: string,
  formContainerClassName: string,
  formMode: string,
  getButtons: string,
  getComponents: func,
  getDefaultValues: func,
  insideFormUseEffect: func,
  isForm: bool,
  shouldGetOnboardingFormValues: bool,
  onSubmit: func
};

FormWrapper.defaultProps = {
  getButtons: () => [],
  getDefaultValues: () => ({}),
  // eslint-disable-next-line no-empty-function
  insideFormUseEffect: () => [() => {}, []],
  shouldGetOnboardingFormValues: false
};

export default FormWrapper;
