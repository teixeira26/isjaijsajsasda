import cn from 'classnames';
import { bool, func, node, string } from 'prop-types';

import Checkmark from '#components/Checkmark';
import Error from '#components/Error';

import Description from './components/Description';

function Checkbox({
  containerClassName,
  label,
  disabled,
  checked,
  labelClassName,
  checkboxClassName,
  onChange,
  disableOnChange,
  defaultChecked,
  tooltipMessage,
  selectedClassName,
  checkmarkClassName,
  error,
  onClick,
  onCheckmarkClick,
  rightTooltip,
  IconComponent,
  disabledLabelClassName,
  tooltipClassName,
  Component,
  link,
  onLinkClick,
  errorLabel,
  children,
  ...checkboxProps
}) {
  return (
    <>
      <div className={cn('flex flex-row items-center', containerClassName)} onClick={onClick}>
        <label className={cn('flex cursor-pointer items-center justify-center', checkboxClassName)}>
          <input
            type="checkbox"
            className="w-0 cursor-pointer overflow-hidden opacity-0"
            disabled={disabled}
            checked={checked}
            onChange={!disableOnChange && onChange}
            defaultChecked={defaultChecked}
            {...checkboxProps}
          />
          <Checkmark
            isSelected={checked}
            data-checked={checked}
            error={error}
            checkboxClassName={checkmarkClassName}
            selectedClassName={selectedClassName}
            onClick={onCheckmarkClick}
          />
        </label>
        {Component ? (
          <Component {...checkboxProps} />
        ) : (
          <>
            <span className={cn(labelClassName, { [disabledLabelClassName]: disabled })}>{label}</span>
            {link && (
              <button
                type="button"
                className="font-bold text-primary-300 hover:underline"
                onClick={onLinkClick}>
                {link}
              </button>
            )}
            {tooltipMessage && (
              <Description
                disabled={disabled}
                tooltipMessage={tooltipMessage}
                rightPosition={rightTooltip}
                IconComponent={IconComponent}
                tooltipClassName={tooltipClassName}
              />
            )}
            {children}
          </>
        )}
      </div>
      {error && errorLabel && <Error message={errorLabel} className="mt-2" />}
    </>
  );
}

Checkbox.propTypes = {
  checkboxClassName: string,
  checked: bool,
  checkmarkClassName: string,
  Component: node,
  containerClassName: string,
  defaultChecked: bool,
  disabled: bool,
  disabledLabelClassName: string,
  disableOnChange: bool,
  error: string,
  errorLabel: string,
  IconComponent: node,
  label: string,
  labelClassName: string,
  link: string,
  rightTooltip: bool,
  selectedClassName: string,
  Tooltip: node,
  tooltipClassName: string,
  tooltipMessage: string,
  onChange: func,
  onCheckmarkClick: func,
  onClick: func,
  onLinkClick: func
};

export default Checkbox;
