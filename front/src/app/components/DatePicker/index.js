import { DayPicker } from 'react-day-picker';
import es from 'date-fns/locale/es';
import { func, instanceOf, oneOf, oneOfType, shape } from 'prop-types';

import { defaultFunction } from '#utils/functions';

import { FROM_YEAR, MODE, MODE_TO_COMPONENT, TO_YEAR } from './constants';
import { getDefaultMonth } from './utils';

function DatePicker({ value, setValue, mode, ...props }) {
  const DateComponent = MODE_TO_COMPONENT[mode] || DayPicker;
  return (
    <DateComponent
      mode={mode}
      selected={value}
      onSelect={setValue}
      defaultMonth={getDefaultMonth(value)}
      fromYear={FROM_YEAR}
      toYear={TO_YEAR}
      captionLayout="dropdown"
      locale={es}
      {...props}
    />
  );
}

DatePicker.propTypes = {
  mode: oneOf(Object.values(MODE)).isRequired,
  setValue: func,
  value: oneOfType([
    instanceOf(Date),
    shape({
      from: instanceOf(Date),
      to: instanceOf(Date)
    })
  ])
};

DatePicker.defaultProps = {
  setValue: defaultFunction
};

export default DatePicker;
