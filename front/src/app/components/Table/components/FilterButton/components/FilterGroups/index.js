import { arrayOf, string, func, shape } from 'prop-types';
import i18next from 'i18next';

import FilterGroup from '../FilterGroup';

import { ReactComponent as CloseIcon } from '#assets/close.svg';
import Button from '#components/Button';
import Badges from '#components/Badges';

import styles from './styles.module.scss';
import { transformFilters } from './utils';

const FilterGroups = ({ filters, currentValues, addValue, remove, exists, close, filterValues }) => {
  const filterGroups = filters.map(({ groupName, field, options }) => (
    <FilterGroup
      key={groupName}
      groupName={groupName}
      options={options}
      isSelected={exists}
      addValue={addValue}
      remove={remove}
      field={field}
    />
  ));

  const onClickFilterButton = () => {
    filterValues();
    close();
  };

  return (
    <div className={styles.optionsContainer}>
      <div className={styles.title}>
        Filtros <CloseIcon className={styles.icon} onClick={onClickFilterButton} />
      </div>
      <div className={styles.options}>
        <Badges
          values={transformFilters(currentValues)}
          remove={remove}
          badgesContainer={styles.badgeContainer}
        />
        {filterGroups}
        <Button buttonClassName={styles.filterButton} onClick={onClickFilterButton}>
          {i18next.t('Table:filterButton')}
        </Button>
      </div>
    </div>
  );
};

FilterGroups.propTypes = {
  addValue: func,
  close: func,
  currentValues: arrayOf(string),
  exists: func,
  filters: arrayOf(shape({})),
  filterValues: func,
  remove: func
};

export default FilterGroups;
