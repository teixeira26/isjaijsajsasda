import { arrayOf, func, oneOfType, shape, string } from 'prop-types';
import cn from 'classnames';
import { isArray } from '@Zerf-dev/utils';

import Checkbox from '#components/Checkbox';
import { defaultFunction } from '#utils/functions';
import { isEmptyElement } from '#utils/array';

import styles from './styles.module.scss';

function CheckboxFilter({ field, options, isChecked, onSelect, containerClassName, emptyState }) {
  return isEmptyElement(options) && emptyState ? (
    <div className="mt-px flex h-10 items-center text-neutral-700">{emptyState}</div>
  ) : (
    <div className={cn(styles.groupContainer, containerClassName)}>
      {options.map(({ label, value, dbKey, labelClassName, ...props }) => {
        const checked = isChecked(field, label);
        const itemClicked = {
          condition: checked,
          field,
          label,
          value: { id: label, label, value, dbKey }
        };
        return (
          <Checkbox
            key={isArray(value) ? value[0] : value}
            label={label}
            checked={checked}
            onClick={() => onSelect(itemClicked)}
            onCheckmarkClick={e => {
              e.preventDefault();
            }}
            labelClassName={cn(styles.checkboxLabel, labelClassName, 'select-none')}
            disableOnChange
            {...props}
          />
        );
      })}
    </div>
  );
}

CheckboxFilter.propTypes = {
  containerClassName: string,
  emptyState: string,
  field: string,
  isChecked: func,
  options: arrayOf(
    shape({
      id: string,
      label: string,
      value: oneOfType([string, arrayOf(string)]),
      dbKey: string
    })
  ),
  onClick: func,
  onSelect: func
};

CheckboxFilter.defaultProps = {
  isChecked: defaultFunction,
  onClick: defaultFunction,
  onSelect: defaultFunction,
  options: []
};

export default CheckboxFilter;
