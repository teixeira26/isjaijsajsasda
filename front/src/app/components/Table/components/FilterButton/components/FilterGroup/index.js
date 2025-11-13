import { arrayOf, string } from 'prop-types';

import CheckboxWrapper from '../CheckboxWrapper';

import { isEmptyElement } from '#utils/array';

import styles from './styles.module.scss';

const FilterGroup = ({ groupName, options, ...props }) => (
  <div className={styles.groupContainer}>
    <p className={styles.groupName}>{groupName}</p>
    {!isEmptyElement(options) &&
      options.map(({ label, value }) => (
        <CheckboxWrapper key={label} label={label} value={value} {...props} />
      ))}
  </div>
);

FilterGroup.propTypes = {
  options: arrayOf(string).isRequired,
  groupName: string
};

export default FilterGroup;
