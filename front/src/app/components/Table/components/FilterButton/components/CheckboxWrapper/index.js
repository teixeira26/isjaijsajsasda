import { arrayOf, func, oneOf, string } from 'prop-types';

import Checkbox from '#components/Checkbox';

import styles from './styles.module.scss';

function CheckboxWrapper({ field, label, value, isSelected, addValue, remove }) {
  const checkBoxIsSelected = isSelected(field, value);

  const handleOnChange = () =>
    checkBoxIsSelected ? remove(field, label) : addValue(field, { [label]: value });

  return (
    <Checkbox
      key={label}
      checked={checkBoxIsSelected}
      label={label}
      onChange={handleOnChange}
      containerClassName={styles.container}
      labelClassName={styles.label}
    />
  );
}

CheckboxWrapper.propTypes = {
  addValue: func,
  field: string,
  isSelected: func,
  label: string,
  remove: func,
  value: oneOf([string, arrayOf(string)])
};

export default CheckboxWrapper;
