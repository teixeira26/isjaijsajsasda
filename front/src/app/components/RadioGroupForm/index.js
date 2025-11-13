import { arrayOf, func, shape, string } from 'prop-types';

import { getError } from '#components/MappingFormInput/utils';
import RadioGroup from '#components/RadioGroup';
import Error from '#components/Error';
import { optionPropTypes } from '#propTypes/option';

import styles from './styles.module.scss';
import { useRadioGroupForm } from './hooks';

function RadioGroupForm({ name, options, onChange, validation, errors, ...formProps }) {
  const { onCheckChange, defaultOption, register } = useRadioGroupForm({
    name,
    onChange,
    options,
    formProps
  });
  const errorMessage = getError(errors || {}, name);

  return (
    <div className={styles.container}>
      <RadioGroup
        options={options}
        register={register(name, validation)}
        defaultOption={defaultOption}
        onChange={onCheckChange}
        className={styles.groupContainer}
        checkmarkSelectedClassName={styles.checkmarkSelected}
        labelClassName={styles.label}
        error={!!errorMessage}
      />
      <Error message={errorMessage} />
    </div>
  );
}

RadioGroupForm.propTypes = {
  errors: shape({}),
  name: string,
  options: arrayOf(optionPropTypes),
  validation: shape({}),
  onChange: func
};

export default RadioGroupForm;
