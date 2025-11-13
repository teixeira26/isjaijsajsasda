import { arrayOf, func, string, bool, shape, oneOfType, instanceOf, node } from 'prop-types';
import React, { useState, useEffect, useMemo } from 'react';
import cn from 'classnames';

import { optionPropTypes } from '#propTypes/option';
import { isEmptyElement } from '#utils/array';

import styles from './styles.module.scss';
import SearchPlaceholder from './components/SearchPlaceHolder';
import { defaultMatchCondition } from './utils';
import Options from './components/Options';
import SelectedOption from './components/SelectedOption';

function SingleOption({
  name,
  optionClassName,
  optionsContainerClassName,
  options,
  defaultValue,
  handleOpen,
  handleSelect,
  placeholder,
  valueClassName,
  open,
  valueToLabel,
  showSelectedValue,
  disabled,
  searchable,
  error,
  dropDownRef,
  searchPlaceHolder,
  matchCondition,
  optionToValue,
  SelectedComponent = SelectedOption,
  withDefaultValue,
  colors,
  emptyState,
  ...props
}) {
  const [selectedValue, setSelectedValue] = useState(defaultValue);
  const [searchValue, setSearchValue] = useState('');

  const filteredOptions = useMemo(() => options.filter(matchCondition(searchValue))).map(
    option => ({
      ...option,
      className: `${optionClassName} ${option.className || ''}`
    }),
    [searchValue, options]
  );

  useEffect(() => {
    if (!open && searchable) {
      setSearchValue('');
    }
  }, [open]);

  const handleSelectOption = option => () => {
    if (showSelectedValue) {
      setSelectedValue(option);
    }
    handleOpen();
    handleSelect(optionToValue(option));
  };

  useEffect(() => {
    if (withDefaultValue) {
      setSelectedValue(defaultValue);
    }
  }, [defaultValue]);

  return (
    <>
      <div
        className={cn(styles.selectContainer, { [styles.disabled]: disabled })}
        onClick={disabled ? null : handleOpen}>
        <div className={cn(styles.valueAndImg)}>
          {searchable && open ? (
            <SearchPlaceholder
              name={name}
              searchPlaceHolder={searchPlaceHolder}
              setSearchValue={setSearchValue}
            />
          ) : (
            <SelectedComponent
              valueClassName={valueClassName}
              placeholder={placeholder}
              error={error}
              valueToLabel={valueToLabel}
              selectedValue={selectedValue}
              value={selectedValue?.value}
              colors={colors}
            />
          )}
        </div>
      </div>
      {open && !isEmptyElement(filteredOptions) && (
        <Options
          optionsContainerClassName={optionsContainerClassName}
          dropDownRef={dropDownRef}
          filteredOptions={filteredOptions}
          handleSelectOption={handleSelectOption}
          selectedValue={selectedValue}
          colors={colors}
          {...props}
        />
      )}
      {open && isEmptyElement(filteredOptions) && !!emptyState && (
        <div
          ref={dropDownRef}
          className="absolute left-0 top-full -z-10 max-h-75 w-full overflow-hidden overflow-y-auto rounded-b-md bg-white p-3 shadow-[0_1.5px_0_#117F8D,1.5px_0_0_#117F8D,-1.5px_0_0_#117F8D]">
          {emptyState}
        </div>
      )}
    </>
  );
}

SingleOption.propTypes = {
  colors: arrayOf(shape({ bgColor: string })),
  defaultValue: oneOfType([shape({ value: string, label: string }), string]),
  disabled: bool,
  dropDownRef: oneOfType([func, shape({ current: instanceOf(Element) })]),
  emptyState: string,
  error: string,
  handleOpen: func,
  handleSelect: func,
  matchCondition: func,
  name: string,
  open: bool,
  optionClassName: string,
  options: arrayOf(optionPropTypes),
  optionsContainerClassName: string,
  optionToValue: func,
  placeholder: string,
  searchable: bool,
  searchPlaceHolder: string,
  SelectedComponent: node,
  showSelectedValue: bool,
  valueClassName: string,
  valueToLabel: func,
  withDefaultValue: bool
};

SingleOption.defaultProps = {
  matchCondition: defaultMatchCondition,
  optionClassName: '',
  optionToValue: option => option?.value,
  options: [],
  searchable: false,
  showSelectedValue: true,
  valueToLabel: value => value?.label,
  withDefaultValue: true
};

export default SingleOption;
