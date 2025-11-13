import cn from 'classnames';
import { node, string } from 'prop-types';

function OptionLabel({ label, value, isSelected, handleSelect, className, Icon, ...optionProps }) {
  return (
    <span
      onClick={handleSelect({ label, value })}
      value={value}
      className={cn('min-h-11 p-3 text-base font-normal', className, {
        'hover:bg-hover': !isSelected,
        'bg-table-row !font-bold text-primary-300': isSelected
      })}
      {...optionProps}>
      {!!Icon && <Icon />}
      {label}
    </span>
  );
}

OptionLabel.propTypes = {
  className: string,
  handleSelect: string,
  Icon: node,
  isSelected: string,
  label: string,
  value: string
};

export default OptionLabel;
