/* eslint-disable complexity */
import React, { useRef } from 'react';
import { string, func, bool, node, shape } from 'prop-types';
import cn from 'classnames';

import Error from '../Error';
import LoadingWrapper from '../LoadingWrapper';

import { useDropDown } from '#hooks/useDropDown';
import Label from '#components/Label';
import { useHover } from '#hooks/useHover';

import { getIconClassName, getSelectStyles, mapToOption } from './utils';
import { useSelect } from './hooks';

const Select = ({
  iconClassName,
  onSelect,
  onIconClick = () => null,
  name,
  label,
  setValue,
  isSmall,
  clearErrors,
  loading,
  value,
  type,
  error,
  errorClassName,
  className,
  labelClassName,
  selectClassName,
  showError,
  Icon,
  showBorder,
  subLabel,
  disabled,
  subLabelClassName,
  defaultValue,
  translationKey,
  mapValueToOption,
  tooltip,
  isTooltipShown,
  tooltipClassName,
  ...props
}) => {
  const ref = useRef();
  const [isShown, setIsShown] = useHover();
  const { isOpen, handleOpen, dropDownRef } = useDropDown();

  const { handleSelect, handleOnClickIcon, Component, defaultOption, IconComponent } = useSelect({
    defaultValue,
    mapValueToOption,
    value,
    type,
    onSelect,
    setValue,
    clearErrors,
    name,
    handleOpen,
    onIconClick,
    translationKey,
    Icon
  });

  return (
    <LoadingWrapper loading={!!loading}>
      <div
        className={cn('relative mb-2 flex w-full flex-col', className)}
        onMouseEnter={setIsShown(true)}
        onMouseLeave={setIsShown(false)}>
        {!!subLabel && <span className={subLabelClassName}>{subLabel}</span>}
        <div
          className={getSelectStyles({
            selectClassName,
            isOpen,
            error,
            isSmall,
            showBorder,
            disabled,
            type
          })}>
          {!!label && !isSmall && (
            <label
              htmlFor={name}
              className={cn(
                labelClassName ||
                  'absolute -top-3 left-2 animate-appear overflow-hidden bg-white px-1 text-sm text-neutral-700 content-[""]',
                { '!text-danger-300': !!error, '!text-primary-300': isOpen && !error }
              )}>
              {label}
            </label>
          )}
          <Component
            name={name}
            open={isOpen}
            error={error}
            handleOpen={handleOpen}
            timeRef={ref}
            handleSelect={handleSelect}
            disabled={disabled}
            defaultValue={defaultOption}
            dropDownRef={dropDownRef}
            {...props}
          />
          <IconComponent
            onClick={disabled ? null : handleOnClickIcon}
            className={
              Icon ? iconClassName : getIconClassName({ iconClassName, disabled, isOpen, error, type })
            }
          />
        </div>
        {showError && <Error message={error} className={errorClassName} />}
        {isShown && (
          <Label
            isShown={isTooltipShown}
            className={cn(
              'left-[72%] flex !w-80 flex-col items-center justify-center px-3 py-3 !font-normal',
              tooltipClassName
            )}
            label={tooltip}
          />
        )}
      </div>
    </LoadingWrapper>
  );
};

Select.propTypes = {
  type: string.isRequired,
  className: string,
  clearErrors: func,
  defaultValue: shape({ label: string, value: string }),
  disabled: bool,
  error: string,
  errorClassName: string,
  Icon: node,
  iconClassName: string,
  isSmall: bool,
  isTooltipShown: bool,
  label: string,
  labelClassName: string,
  loading: bool,
  mapValueToOption: func,
  name: string,
  selectClassName: string,
  setValue: func,
  showBorder: bool,
  showError: bool,
  subLabel: string,
  subLabelClassName: string,
  tooltip: string,
  tooltipClassName: string,
  translationKey: string,
  value: string,
  onIconClick: func,
  onSelect: func
};

Select.defaultProps = {
  className: '',
  error: '',
  mapValueToOption: mapToOption,
  name: '',
  selectClassName: '',
  showBorder: true,
  showError: true
};

export default Select;
