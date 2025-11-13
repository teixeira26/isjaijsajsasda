import { useEffect } from 'react';
import { bool, func, string, elementType } from 'prop-types';
import cn from 'classnames';

import Error from '../Error';
import Input from '../Input';

import { ReactComponent as ErrorIcon } from '#assets/input-error.svg';
import { ReactComponent as CheckedIcon } from '#assets/checked.svg';

import styles from './styles.module.scss';
import Label from './components/Label';

function DefaultFormInput({
  name,
  label,
  error,
  className,
  inputClassName,
  labelClassName,
  errorClassName,
  labelContainerClassName,
  value,
  textArea,
  upperRightChild: UpperRightChild,
  insideInputChild: InsideInputChild,
  leftInputIcon: LeftInputIcon,
  insideInputChildClassName,
  hasRightIcon,
  showIcon,
  showError,
  showBorder,
  renderBeforeClick,
  description,
  descriptionClassName,
  errorLabel,
  withCheck,
  resetErrorOnChange,
  withTextAreaClassName,
  ...inputProps
}) {
  const handleClick = () => document.getElementById(name)?.focusin?.();
  useEffect(() => {
    if (renderBeforeClick) {
      handleClick();
    }
  }, [renderBeforeClick]);

  return (
    <div className={cn('relative [&>div>label]:focus-within:text-primary-300', className)}>
      <Label
        label={label}
        labelClassName={labelClassName}
        labelContainerClassName={cn(labelContainerClassName)}
        description={description}
        descriptionClassName={descriptionClassName}
        name={name}
        UpperRightChild={UpperRightChild}
        error={error}
      />
      <div
        className={cn(
          'relative box-border flex h-14 flex-row items-center rounded-md border border-solid border-neutral-500 p-4 text-base font-normal focus-within:border-[1.5px] focus-within:border-primary-300',
          inputClassName,
          {
            'outline-dange-300 !border-[1.5px] !border-danger-300': !!error,
            '!h-auto min-h-24': withTextAreaClassName && textArea,
            '!border-b-0': !showBorder,
            'pl-18': !!LeftInputIcon,
            'pr-14': hasRightIcon
          }
        )}
        onClick={handleClick}>
        {LeftInputIcon && (
          <span
            className={cn(
              'absolute inset-0 right-auto flex flex-row items-center justify-center border-r border-solid border-r-inherit',
              {
                '!border-r-danger-300': !!error
              }
            )}>
            <LeftInputIcon
              className={cn('w-14 px-4', {
                '[&>path]:stroke-danger-300': !!error
              })}
            />
          </span>
        )}
        <Input
          name={name}
          textArea={textArea}
          error={error}
          value={value}
          resetErrorOnChange={resetErrorOnChange}
          {...inputProps}
        />
        <span className={insideInputChildClassName}>
          <InsideInputChild />
        </span>
        {showIcon && value && withCheck && !error && (
          <CheckedIcon className="h-6 w-6 transition-colors duration-300 ease-in" />
        )}
        {showIcon && error && (
          <ErrorIcon className="h-6 w-6 transition-colors duration-300 ease-in [&>path]:stroke-danger-300" />
        )}
      </div>
      {showError && <Error message={error} className={errorClassName} label={errorLabel} />}
    </div>
  );
}

DefaultFormInput.propTypes = {
  label: string.isRequired,
  name: string.isRequired,
  className: string,
  description: string,
  descriptionClassName: string,
  error: string,
  errorClassName: string,
  errorLabel: string,
  format: func,
  hasRightIcon: bool,
  inputClassName: string,
  insideInputChild: elementType,
  insideInputChildClassName: string,
  labelClassName: string,
  labelContainerClassName: string,
  leftInputIcon: elementType,
  renderBeforeClick: bool,
  resetErrorOnChange: func,
  showBorder: bool,
  showError: bool,
  showIcon: bool,
  textArea: bool,
  upperRightChild: elementType,
  value: string,
  withCheck: bool,
  withTextAreaClassName: bool
};

DefaultFormInput.defaultProps = {
  className: styles.defaultContainer,
  insideInputChild: () => null,
  showBorder: true,
  showError: true,
  showIcon: true,
  textArea: false,
  upperRightChild: () => null,
  withTextAreaClassName: true
};

export default DefaultFormInput;
