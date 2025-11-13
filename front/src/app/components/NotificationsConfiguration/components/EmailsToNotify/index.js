import { string } from 'prop-types';
import { useFieldArray } from 'react-hook-form';
import i18next from 'i18next';
import { useDispatch } from 'react-redux';

import SectionTitle from '../SectionTitle';
import { mapUpdatedValues } from '../../mappers';

import { ReactComponent as Add } from '#assets/add-2.svg';
import AuthActions from '#redux/Auth/actions';

import EmailInput from './components/EmailInput';
import { MAX_EMAILS } from './constants';
import styles from './styles.module.scss';
import { getDefaultValues } from './utils';
import CustomCheckInput from './components/CustomCheckInput';

function EmailsToNotify({ name, checkboxName, inputName, title, description, ...formProps }) {
  const dispatch = useDispatch();
  const { control, getValues } = formProps;
  const { fields, append, remove } = useFieldArray({
    control,
    name
  });
  const updateValues = () =>
    dispatch(AuthActions.updateUser({ user: mapUpdatedValues(formProps), shouldRedirect: false }));
  const removeEmail = value => {
    remove(value);
    updateValues();
  };

  const canAddNewEmail = fields.length < MAX_EMAILS;

  const getEmails = () => getValues(name)?.map(field => field?.email);

  const addNewInput = () => append(getDefaultValues({ checkboxName, inputName }));

  return (
    <div className={styles.container}>
      <SectionTitle title={title} description={description} containerClassName={styles.titleContainer} />
      <div className={styles.inputsContainer}>
        {fields.map((field, index) => (
          <div className={styles.innerContainer} key={field.id}>
            <CustomCheckInput name={`${name}.${index}.${checkboxName}`} {...formProps} />
            <EmailInput
              name={`${name}.${index}.${inputName}`}
              getEmails={getEmails}
              remove={() => removeEmail(index)}
              onSave={updateValues}
              {...formProps}
            />
          </div>
        ))}
        {canAddNewEmail && (
          <div className={styles.addFieldsButton} onClick={addNewInput}>
            <p>{i18next.t('Buttons:addEmail')}</p>
            <Add />
          </div>
        )}
      </div>
    </div>
  );
}

EmailsToNotify.propTypes = {
  checkboxName: string,
  description: string,
  inputName: string,
  name: string,
  title: string
};

export default EmailsToNotify;
