import cn from 'classnames';
import { bool, func, node, oneOfType, shape, string } from 'prop-types';

import Error from '../Error';

import styles from './styles.module.scss';

function EditableField({
  isEditing,
  containerClassName,
  inputClassName,
  textClassName,
  showError,
  errorMessage,
  inputRef,
  placeholder,
  paddingWhenEditing,
  ...props
}) {
  return (
    <div className={cn(styles.container, containerClassName)}>
      <div
        className={cn(styles.editableFieldContainer, {
          [styles.editing]: isEditing,
          [styles.inputError]: !!showError,
          [styles.zeroPadding]: paddingWhenEditing && !isEditing,
          [styles.addPadding]: paddingWhenEditing && isEditing
        })}>
        <input
          className={cn(styles.editableField, textClassName && !isEditing ? textClassName : inputClassName)}
          placeholder={isEditing && placeholder}
          disabled={!isEditing}
          ref={inputRef}
          {...props}
        />
      </div>
      {showError && <Error message={errorMessage} />}
    </div>
  );
}

EditableField.propTypes = {
  containerClassName: string,
  errorMessage: string,
  inputClassName: string,
  inputRef: oneOfType([
    func,
    shape({
      current: node
    })
  ]),
  isEditing: bool,
  paddingWhenEditing: bool,
  placeholder: string,
  showError: bool,
  textClassName: string
};

EditableField.defaultProps = {
  paddingWhenEditing: false,
  showError: false,
  textClassName: ''
};

export default EditableField;
