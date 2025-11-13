import cn from 'classnames';
import { func, string } from 'prop-types';
import i18next from 'i18next';

import { ARROW_WIDTH } from '../../constants';

import { ReactComponent as ArrowIcon } from '#assets/arrow-down.svg';
import { getMonths } from '#utils/date';

import { useMonthPicker } from './hooks';
import MonthCell from './components/MonthCell';
import { YEAR_NAVIGATION_KEYS } from './constants';

function MonthPickerCalendar({ onChange, selected }) {
  const {
    selectedMonth,
    minYear,
    currentYear,
    handleChange,
    handleKeyPress,
    handleNextYear,
    handlePrevYear
  } = useMonthPicker({ onChange, selected });

  const onKeyDown = (key, handleFunction) => e => handleKeyPress(e, key, handleFunction);

  const months = getMonths(currentYear);
  return (
    <div className="grid w-65 gap-4 rounded-md bg-white p-4 shadow-[0_5px_10px_rgba(20,85,104,0.15)]">
      <div className="flex items-center justify-between text-lg font-bold text-neutral-700">
        <ArrowIcon
          width={ARROW_WIDTH}
          tabIndex={0}
          className={cn(
            'rotate-90 cursor-pointer stroke-neutral-700 stroke-2 focus:outline focus:outline-2 focus:outline-offset-4 focus:outline-neutral-700',
            { invisible: currentYear === minYear }
          )}
          onKeyDown={onKeyDown(YEAR_NAVIGATION_KEYS.PREV, handlePrevYear)}
          onClick={handlePrevYear}
        />
        <span className="text-lg font-bold text-neutral-700">{currentYear}</span>
        <ArrowIcon
          width={ARROW_WIDTH}
          tabIndex={0}
          className="rotate-[270deg] cursor-pointer stroke-neutral-700 stroke-2 focus:outline focus:outline-2 focus:outline-offset-4 focus:outline-neutral-700"
          onKeyDown={onKeyDown(YEAR_NAVIGATION_KEYS.NEXT, handleNextYear)}
          onClick={handleNextYear}
        />
      </div>
      <div className="grid grid-cols-3 grid-rows-4 gap-2" role="grid">
        {months.map(({ label, value, disabled }) => (
          <MonthCell
            key={value.format('MM-YYYY')}
            value={value}
            disabled={disabled}
            handleChange={handleChange}
            selected={selectedMonth}
            ariaLabel={i18next.t('MonthPicker.selectLabel', {
              month: value.format('MMMM'),
              year: currentYear
            })}>
            {label}
          </MonthCell>
        ))}
      </div>
    </div>
  );
}

MonthPickerCalendar.propTypes = {
  selected: string,
  onChange: func
};

export default MonthPickerCalendar;
