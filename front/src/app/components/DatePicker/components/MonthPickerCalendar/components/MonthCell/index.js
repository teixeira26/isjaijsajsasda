import cn from 'classnames';
import { bool, elementType, func, shape, string } from 'prop-types';

import { MONTH } from '#constants/dates';

function MonthCell({ selected, value, disabled, handleChange, children, ariaLabel }) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      tabIndex={0}
      disabled={disabled}
      className={cn(
        {
          '!border-transparent bg-hover': selected && value.isSame(selected, MONTH)
        },
        'w-full rounded-md border border-solid border-neutral-400 px-3 py-2',
        'hover:border-karaka hover:bg-wild-sand',
        'disabled:cursor-normal disabled:bg-white disabled:opacity-50'
      )}
      role="gridcell"
      onClick={() => handleChange(value)}
      aria-selected={selected && value.isSame(selected, MONTH)}>
      <span className="text-base font-normal tracking-wide">{children}</span>
    </button>
  );
}

MonthCell.propTypes = {
  ariaLabel: string,
  children: elementType,
  disabled: bool,
  handleChange: func,
  selected: string,
  value: shape({})
};

export default MonthCell;
