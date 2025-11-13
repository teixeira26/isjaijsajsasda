import { bool, func, string } from 'prop-types';
import cn from 'classnames';

import FormCheckInput from '#components/FormCheckInput';
import ToggleSwitch from '#components/ToggleSwitch';

function CardsNotification({
  name,
  title,
  onChange,
  buttonText,
  onClick,
  containerClassName,
  disabled,
  disabledClassName,
  ...formProps
}) {
  const handleChange = (setIsActive, isActive, setValue) => () => {
    onChange?.(!isActive);
    setIsActive();
    setValue(!isActive);
  };

  return (
    <div className="flex w-full flex-row items-center justify-between">
      <div className={cn('flex flex-row items-center gap-3', containerClassName)}>
        <FormCheckInput
          name={name}
          CustomCheckInput={({ isActive, setIsActive, setValue }) => (
            <ToggleSwitch
              disabled={disabled}
              register={formProps?.register}
              isChecked={isActive}
              onChange={handleChange(setIsActive, isActive, setValue)}
              disabledClassName={disabledClassName}
            />
          )}
          {...formProps}
        />
        <span className={`font-bold ${disabled ? 'text-neutral-300' : 'text-neutral-700'}`}>{title}</span>
      </div>
      {!!buttonText && (
        <div onClick={onClick} className="cursor-pointer text-tuna underline">
          {buttonText}
        </div>
      )}
    </div>
  );
}

CardsNotification.propTypes = {
  buttonText: string,
  containerClassName: string,
  disabled: bool,
  disabledClassName: string,
  name: string,
  title: string,
  onChange: func,
  onClick: func
};

export default CardsNotification;
