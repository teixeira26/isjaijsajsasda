import i18next from 'i18next';

import { ReactComponent as FilterIcon } from '#assets/filter.svg';
import Button from '#components/Button';
import { useDropDown } from '#hooks/useDropDown';

import styles from './styles.module.scss';
import FilterGroups from './components/FilterGroups';

const FilterButton = ({ ...props }) => {
  const { isOpen, handleOpen, dropDownRef } = useDropDown();

  return (
    <div className={styles.container}>
      <Button className={styles.filterButton} onClick={handleOpen} Icon={FilterIcon} disabled={isOpen}>
        <p>{i18next.t('Table:filterButton')}</p>
      </Button>
      {isOpen && (
        <div className={styles.optionsContainer} ref={dropDownRef}>
          <FilterGroups close={handleOpen} {...props} />
        </div>
      )}
    </div>
  );
};

export default FilterButton;
