import { arrayOf, func, string, shape } from 'prop-types';
import cn from 'classnames';

import { ReactComponent as Add } from '#assets/add-element.svg';
import Input from '#components/BasicInput';

import { useEmailInput } from './hooks';
import UserEmails from './components/UserEmails';
import styles from './styles.module.scss';

const EmailInput = ({
  label,
  name,
  placeholder,
  defaultValue,
  setValue,
  setError,
  clearErrors,
  control,
  validation
}) => {
  const { email, emails, remove, onClick, onChange, onSubmit, onKeyPress, inputRef, containerRef, error } =
    useEmailInput({
      name,
      defaultValue,
      setValue,
      setError,
      clearErrors,
      control,
      validation
    });

  return (
    <div
      className={cn(styles.emailInput, {
        [styles.emailInputContainerDefault]: emails.length === 0,
        [styles.emailInputContainer]: emails.length > 0
      })}>
      <Input
        inputRef={inputRef}
        label={label}
        name={name}
        value={email}
        placeholder={placeholder}
        actions={{ onChange, onSubmit, onKeyPress }}
        Icon={<Add className={styles.icon} onClick={onClick} />}
        error={error}
        containerRef={containerRef}
        showError
      />
      <UserEmails emails={emails} handleAction={remove} />
    </div>
  );
};

EmailInput.propTypes = {
  clearErrors: func,
  control: shape({}),
  defaultValue: arrayOf(string),
  label: string,
  name: string,
  placeholder: string,
  setError: func,
  setValue: func,
  validation: shape({
    required: string
  })
};

export default EmailInput;
