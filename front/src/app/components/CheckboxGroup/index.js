import { forwardRef } from 'react';
import { string, bool, func, arrayOf, shape } from 'prop-types';

import Checkbox from '#components/Checkbox';

function CheckboxGroupWithRef(
  { children, className, disabled, getValue, items, name, onChange, value = [], ...props },
  forwardedRef
) {
  return (
    <fieldset>
      <div ref={forwardedRef} className={className} {...props}>
        {items.map((item, index) => {
          const itemValue = getValue(item);
          return (
            <Checkbox
              key={itemValue}
              disabled={disabled}
              data-checked={!!value?.includes(itemValue)}
              checked={!!value?.includes(itemValue)}
              id={`${name}-${itemValue}`}
              name={name}
              onChange={event =>
                onChange(
                  event.target.checked
                    ? [...value, itemValue]
                    : value.filter(currentItem => currentItem !== itemValue)
                )
              }
              value={itemValue}
              {...props}
              {...item}>
              {children?.(item, index)}
            </Checkbox>
          );
        })}
      </div>
    </fieldset>
  );
}

CheckboxGroupWithRef.propTypes = {
  checkboxClassName: string,
  className: string,
  disabled: bool,
  getValue: func,
  items: arrayOf(shape({})),
  name: string,
  value: arrayOf(string),
  onChange: func
};

const CheckboxGroup = forwardRef(CheckboxGroupWithRef);

export default CheckboxGroup;
