import { arrayOf, func, node, string } from 'prop-types';
import cn from 'classnames';

import FilterButton from '#components/FilterButton';
import SearchBar from '#components/SearchBar';
import { isEmptyElement } from '#utils/array';
import { defaultFunction } from '#utils/functions';

import styles from './styles.module.scss';

const FilterOptions = ({
  searchValue,
  setSearchValue,
  filters,
  values,
  addValue,
  removeValue,
  isChecked,
  getValue,
  filterFiles,
  searchBarPlaceholder,
  onSelect,
  children: extraButtons,
  FilterComponent = FilterButton,
  innerContainerClassName
}) => (
  <div className={styles.container}>
    <div className={cn(styles.innerContainer, innerContainerClassName)}>
      {searchBarPlaceholder && (
        <SearchBar value={searchValue} onChange={setSearchValue} placeholder={searchBarPlaceholder} />
      )}
      {!isEmptyElement(filters) && (
        <FilterComponent
          filters={filters}
          values={values}
          addValue={addValue}
          removeValue={removeValue}
          isChecked={isChecked}
          getValue={getValue}
          filterFiles={filterFiles}
          onSelect={onSelect}
          containerClassName="!w-44"
        />
      )}
    </div>
    {extraButtons}
  </div>
);

FilterOptions.propTypes = {
  addValue: func,
  FilterComponent: node,
  filterFiles: func,
  filters: string,
  getValue: func,
  innerContainerClassName: string,
  isChecked: func,
  removeValue: func,
  searchBarPlaceholder: string,
  searchValue: string,
  setSearchValue: func,
  values: arrayOf(string),
  onSelect: func
};

FilterOptions.defaultProps = {
  FilterComponent: FilterButton,
  addValue: defaultFunction,
  filterFiles: defaultFunction,
  getValue: defaultFunction,
  isChecked: defaultFunction,
  onSelect: defaultFunction,
  removeValue: defaultFunction
};

export default FilterOptions;
