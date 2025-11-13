import { bool, func, string } from 'prop-types';
import cn from 'classnames';
import { useState, useEffect } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';

import DatePicker from '#components/DatePicker';
import { buildDateDDMMYYY } from '#utils/date';
import { identity } from '#utils/functions';

function DateSelect({
  disabled,
  handleOpen,
  open,
  valueClassName,
  placeholder,
  handleSelect,
  optionToValue,
  valueToLabel,
  dropDownRef,
  defaultValue,
  closeOnSelect,
  mode,
  error,
  onDayClick,
  ...props
}) {
  const [selectedValue, setSelectedValue] = useState(defaultValue);
  const handleSelectOption = option => {
    setSelectedValue(option);
    if (closeOnSelect) {
      handleOpen();
    }
    handleSelect(optionToValue(option));
  };

  useEffect(() => {
    handleSelectOption(defaultValue);
  }, [defaultValue]);

  return (
    <>
      <PopoverPrimitive.Root open={open} onOpenChange={handleOpen}>
        <PopoverPrimitive.Trigger asChild>
          <div
            className={cn('relative flex h-full w-full cursor-pointer flex-row', {
              '!cursor-default bg-neutral-500 opacity-50': disabled
            })}>
            <span
              className={cn('overflow-hidden text-ellipsis', valueClassName, {
                'relative top-0 min-h-5 w-full overflow-hidden text-ellipsis whitespace-nowrap text-neutral-500 transition-all duration-100 ease-linear':
                  !selectedValue,
                '!text-danger-300': !!error
              })}>
              {selectedValue ? valueToLabel(selectedValue) : placeholder}
            </span>
          </div>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            className="z-50"
            align="start"
            onOpenAutoFocus={event => event.preventDefault()}>
            <div ref={dropDownRef} className="absolute -left-[18px] top-[18px] w-72">
              <DatePicker
                mode={mode}
                value={selectedValue}
                setValue={onDayClick ? undefined : handleSelectOption}
                selectedValue={selectedValue}
                className="h-80 w-64 rounded-md bg-white p-4 shadow-md"
                showOutsideDays
                onDayClick={onDayClick ? onDayClick?.(handleSelectOption) : undefined}
                onChange={handleSelectOption}
                {...props}
              />
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </>
  );
}

DateSelect.propTypes = {
  closeOnSelect: bool,
  defaultValue: string,
  disabled: bool,
  dropDownRef: string,
  error: bool,
  handleOpen: func,
  handleSelect: func,
  mode: string,
  open: bool,
  optionToValue: func,
  placeholder: string,
  valueClassName: string,
  valueToLabel: func,
  onDayClick: func
};

DateSelect.defaultProps = {
  closeOnSelect: true,
  disabled: false,
  mode: 'single',
  optionToValue: identity,
  placeholder: '',
  valueToLabel: buildDateDDMMYYY
};

export default DateSelect;
