import { bool, func, node, objectOf, string } from 'prop-types';
import cn from 'classnames';

import Error from '#components/Error';

import styles from './styles.module.scss';

const Input = ({
  label,
  error,
  actions,
  Icon,
  errorClassName,
  showIconError,
  containerClass,
  inputContainerClass,
  inputClass,
  inputRef,
  containerRef,
  showError,
  textArea,
  children,
  ...inputProps
}) => {
  const Component = textArea ? 'textarea' : 'input';
  return (
    <div className={cn(styles.container, containerClass)}>
      {!!label && (
        <div
          className={cn(styles.label, {
            [styles.labelError]: !!error
          })}>
          {label}
        </div>
      )}
      <div
        className={cn(styles.inputContainer, inputContainerClass, {
          [styles.containerError]: !!error
        })}
        ref={containerRef}>
        <Component
          className={cn(styles.input, inputClass, {
            'placeholder:!text-danger-300': !!error
          })}
          ref={inputRef}
          {...actions}
          {...inputProps}
        />
        {Icon && (
          <div
            className={cn(styles.icon, {
              [styles.iconError]: !!error && showIconError
            })}>
            {Icon}
          </div>
        )}
      </div>
      {children}
      {showError && <Error message={error} className={errorClassName} />}
    </div>
  );
};

Input.propTypes = {
  actions: objectOf(func),
  children: node,
  containerClass: string,
  containerRef: func,
  error: string,
  errorClassName: string,
  Icon: node,
  inputClass: string,
  inputContainerClass: string,
  inputRef: func,
  label: string,
  showError: bool,
  showIcon: bool,
  showIconError: bool,
  textArea: bool
};

Input.defaultProps = {
  showIconError: true
};

export default Input;
