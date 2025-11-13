import { func, string } from 'prop-types';
import i18next from 'i18next';

import IconButton from '#components/IconButton';
import EditableField from '#components/EditableField';
import { defaultFunction } from '#utils/functions';

import styles from './styles.module.scss';
import { useEmailInput } from './hooks';

function EmailInput({ name, getEmails, remove, onSave, ...formProps }) {
  const {
    buttons,
    isEditing,
    registerProps: { ref, onBlur, onChange },
    value,
    error
  } = useEmailInput({ name, remove, onSave, getEmails, formProps });

  return (
    <>
      <EditableField
        name={name}
        value={value}
        onBlur={onBlur}
        onChange={onChange}
        inputRef={ref}
        isEditing={isEditing}
        placeholder={i18next.t('Inputs:email.placeholder')}
        containerClassName={styles.editableFieldContainer}
        showError
        errorMessage={error}
      />
      <div className={styles.buttonsContainer}>
        {buttons.map(({ id, Icon, ...otherProps }) => (
          <IconButton key={id} {...otherProps}>
            <Icon />
          </IconButton>
        ))}
      </div>
    </>
  );
}

EmailInput.propTypes = {
  getEmails: func,
  name: string,
  remove: func,
  onSave: func
};

EmailInput.defaultProps = {
  getEmails: () => [],
  remove: defaultFunction
};

export default EmailInput;
