import { func, string, bool, shape, arrayOf } from 'prop-types';
import cn from 'classnames';

import { STATUS_COLOR } from '../TaskHeader/constants';

function TaskStatus({
  label,
  value,
  handleSelect,
  isSelected,
  valueToLabel,
  selectedValue,
  className,
  colors
}) {
  const color = colors?.[value]?.bgColor;
  return (
    <div
      onClick={handleSelect?.({ label, value })}
      value={value}
      className={cn('flex flex-row items-center justify-start gap-3', className, {
        'hover:bg-hover': !isSelected && handleSelect,
        'bg-table-row !font-bold text-primary-300': isSelected && handleSelect
      })}>
      <div className={`h-4 w-4 rounded ${color}`} />
      <span>{selectedValue ? valueToLabel(selectedValue) : label}</span>
    </div>
  );
}

TaskStatus.defaultProps = {
  colors: STATUS_COLOR
};

TaskStatus.propTypes = {
  className: string,
  colors: arrayOf(shape({ bgColor: string })),
  handleSelect: func,
  isSelected: bool,
  label: string,
  selectedValue: shape({ label: string }),
  value: string,
  valueToLabel: func
};

export default TaskStatus;
