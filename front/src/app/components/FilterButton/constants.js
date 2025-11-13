import CheckboxFilter from './components/CheckboxFilter';
import DateRangeFilter from './components/DateRangeFilter';

export const FILTER_TYPES = {
  DATE_RANGE: 'dateRange',
  DATE_RANGE_AGGREGATION: 'dateRangeAggregation',
  CHECKBOX: 'checkbox',
  INTERSECT_CHECKBOX: 'intersectCheckbox',
  CHECKBOX_ACTIVATED: 'checkboxActivated'
};

export const FILTER_TYPE_COMPONENT = {
  [FILTER_TYPES.DATE_RANGE]: DateRangeFilter,
  [FILTER_TYPES.DATE_RANGE_AGGREGATION]: DateRangeFilter,
  [FILTER_TYPES.CHECKBOX]: CheckboxFilter,
  [FILTER_TYPES.INTERSECT_CHECKBOX]: CheckboxFilter,
  [FILTER_TYPES.CHECKBOX_ACTIVATED]: CheckboxFilter
};
