import { func, string } from 'prop-types';
import { useEffect, useState } from 'react';
import { useUpdateEffect } from 'react-use';

import DatePicker from '#components/DatePicker';
import { MODE } from '#components/DatePicker/constants';
import { filterValues } from '#propTypes/filters';
import { defaultFunction } from '#utils/functions';

import { getDateRangeLabel, hasEmptyValue } from './utils';

function DateRangeFilter({ field, values, isChecked, getValue, onSelect }) {
  const [date, setDate] = useState(getValue(field, field)?.value);

  useUpdateEffect(() => {
    if (date && !date.to) {
      return;
    }
    onSelect({
      condition: hasEmptyValue(date),
      field,
      label: field,
      value: { id: field, label: getDateRangeLabel(date), value: date }
    });
  }, [date]);

  useEffect(() => {
    if (!isChecked(field, field) && !hasEmptyValue(date)) {
      setDate({});
    }
  }, [values]);

  return <DatePicker mode={MODE.RANGE} value={date} setValue={setDate} />;
}

DateRangeFilter.propTypes = {
  field: string,
  getValue: func,
  isChecked: func,
  values: filterValues,
  onSelect: func
};

DateRangeFilter.defaultProps = {
  getValue: defaultFunction,
  isChecked: defaultFunction,
  onSelect: defaultFunction
};

export default DateRangeFilter;
