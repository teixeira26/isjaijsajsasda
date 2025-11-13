import { arrayOf, func, oneOf, shape, string } from 'prop-types';

import { FILTER_TYPES, FILTER_TYPE_COMPONENT } from '../../constants';

import SlideDown from '#components/SlideDown';
import { filterValues } from '#propTypes/filters';
import { defaultFunction } from '#utils/functions';
import { isNotDateFilter } from '#components/FilterButton/utils';

function FilterGroup({ filters, values, addValue, removeValue, isChecked, onSelect, getValue }) {
  return filters.map(({ label, type, innerContainerClassName, noSlideDown, ...props }) => {
    const FilterComponent = FILTER_TYPE_COMPONENT[type];
    return (
      FilterComponent &&
      (noSlideDown ? (
        <FilterComponent
          values={values}
          addValue={addValue}
          removeValue={removeValue}
          isChecked={isChecked}
          onSelect={onSelect}
          getValue={getValue}
          {...props}
        />
      ) : (
        <SlideDown
          key={label}
          label={label}
          defaultValue={isNotDateFilter(type)}
          innerContainerClassName={innerContainerClassName}>
          <FilterComponent
            values={values}
            addValue={addValue}
            removeValue={removeValue}
            isChecked={isChecked}
            onSelect={onSelect}
            getValue={getValue}
            {...props}
          />
        </SlideDown>
      ))
    );
  });
}

FilterGroup.propTypes = {
  filters: arrayOf(
    shape({
      label: string,
      field: string,
      type: oneOf(Object.values(FILTER_TYPES))
    })
  ),
  isChecked: func,
  removeValue: func,
  values: filterValues,
  onSelect: func
};

FilterGroup.defaultProps = {
  addValue: defaultFunction,
  filters: [],
  isChecked: defaultFunction,
  onSelect: defaultFunction,
  removeValue: defaultFunction,
  values: {}
};

export default FilterGroup;
