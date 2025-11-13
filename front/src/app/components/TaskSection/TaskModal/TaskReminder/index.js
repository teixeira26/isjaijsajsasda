import cn from 'classnames';
import i18next from 'i18next';
import { useState } from 'react';
import { func, string } from 'prop-types';

import { ReactComponent as Clock } from '#assets/clock.svg';
import { useDropDown } from '#hooks/useDropDown';
import Label from '#components/Label';
import { useHover } from '#hooks/useHover';
import Options from '#components/Select/components/SingleOption/components/Options';
import { useSelect } from '#components/Select/hooks';
import { REMINDER_OPTIONS } from '#components/CreateEventModal/constants';

function TaskReminder({ name, setValue, watch }) {
  const [isShown, setIsShown] = useHover();
  const { isOpen, handleOpen, dropDownRef } = useDropDown();
  const defaultValue = watch(name);
  const { handleSelect, defaultOption } = useSelect({
    defaultValue,
    setValue,
    name,
    handleOpen
  });
  const [selectedValue, setSelectedValue] = useState(defaultOption);
  const handleSelectOption = option => () => {
    setSelectedValue(option);
    handleOpen();
    handleSelect(option);
  };

  return (
    <div className="relative flex h-8 w-auto min-w-36 flex-row items-center justify-start gap-2 px-2 hover:cursor-pointer hover:rounded-md hover:bg-white hover:shadow-md">
      <Clock />
      <span
        onMouseEnter={setIsShown(true)}
        onMouseLeave={setIsShown(false)}
        onClick={handleOpen}
        className={cn('mt-px cursor-pointer', {
          'font-bold text-primary-300': isOpen
        })}>
        {selectedValue?.label}
      </span>
      {isOpen && (
        <Options
          optionsContainerClassName="!z-30 !top-10 !rounded-md !bg-white !w-52 !border-0 !shadow-md"
          dropDownRef={dropDownRef}
          handleSelectOption={handleSelectOption}
          selectedValue={selectedValue}
          filteredOptions={REMINDER_OPTIONS}
        />
      )}
      <Label isShown={isShown} className="left-1/2" label={i18next.t('TaskType:reminder')} />
    </div>
  );
}

TaskReminder.propTypes = {
  name: string,
  setValue: func,
  watch: func
};

export default TaskReminder;
