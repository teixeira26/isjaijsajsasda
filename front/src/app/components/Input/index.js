/* eslint-disable no-empty-function */
import { bool, func, number, shape, string } from 'prop-types';
import cn from 'classnames';

import Placeholder from './components/Placeholder';
import styles from './styles.module.scss';
import { useInput } from './hooks';

function Input({
  name,
  handleChange,
  error,
  format,
  register,
  placeholder,
  setValue,
  containerClassName,
  value,
  validatesKeyPress,
  shouldTrim,
  inputTextClassName,
  placeholderClassName,
  textArea,
  staticPlaceholder,
  formState,
  rows = 5,
  type,
  inputLimit,
  resetErrorOnChange,
  ...inputProps
}) {
  const {
    Component,
    handleOnBlurInput,
    onInputChange,
    handleKeyPress,
    focus,
    focused,
    handleOnFocus,
    inputValue,
    restRegistration
  } = useInput({
    formState,
    name,
    textArea,
    value,
    register,
    validatesKeyPress,
    error,
    handleChange,
    shouldTrim,
    setValue,
    type,
    inputLimit,
    resetErrorOnChange
  });

  return (
    <div className={containerClassName || styles.inputContent} onClick={focus}>
      {!!placeholder && !staticPlaceholder && (
        <Placeholder
          className={cn(placeholderClassName, {
            [styles.errorPlaceholder]: !!error
          })}
          focused={!!focused}
          value={!!value}
          textArea={!!textArea}
          placeholder={placeholder}
        />
      )}
      <Component
        className={cn(inputTextClassName, {
          [styles.input]: !textArea,
          [styles.area]: !!textArea
        })}
        id={name}
        placeholder={(staticPlaceholder && placeholder) || ''}
        name={name}
        onFocus={handleOnFocus}
        onBlur={handleOnBlurInput}
        onChange={onInputChange}
        onKeyDown={handleKeyPress}
        value={!focused && !!format ? format(inputValue) : inputValue}
        type={textArea ? 'textarea' : type}
        rows={rows}
        {...restRegistration}
        {...inputProps}
      />
    </div>
  );
}

Input.propTypes = {
  name: string.isRequired,
  containerClassName: string,
  error: string,
  format: func,
  formState: shape({}),
  handleChange: func,
  inputLimit: number,
  inputTextClassName: string,
  placeholder: string,
  placeholderClassName: string,
  register: shape({}),
  resetErrorOnChange: func,
  rows: number,
  setValue: func,
  shouldTrim: bool,
  staticPlaceholder: bool,
  textArea: bool,
  type: string,
  validatesKeyPress: string,
  value: string
};

Input.defaultProps = {
  register: shape({
    onBlur: () => {},
    onChange: () => {}
  }),
  shouldTrim: true,
  staticPlaceholder: false,
  textArea: false
};

export default Input;
