import { arrayOf, func, shape, string } from 'prop-types';

import Badge from '#components/Badge';
import { defaultFunction } from '#utils/functions';

import styles from './styles.module.scss';

function FilterBadges({ options, removeValue }) {
  return (
    <div className={styles.container}>
      {options.map(({ field, id, label }) => (
        <Badge key={id} value={label} onClick={() => removeValue(field, id)} />
      ))}
    </div>
  );
}

FilterBadges.propTypes = {
  options: arrayOf(
    shape({
      field: string,
      id: string,
      label: string
    })
  ),
  removeValue: func
};

FilterBadges.defaultProps = {
  options: [],
  removeValue: defaultFunction
};

export default FilterBadges;
