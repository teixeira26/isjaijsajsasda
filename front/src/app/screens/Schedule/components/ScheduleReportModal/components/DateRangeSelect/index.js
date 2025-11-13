import { bool, func, string } from 'prop-types';
import i18next from 'i18next';

import { DEFAULT_DATES, FIELDS, RANGE_TO_MAPPER, VALIDATE_MODE } from '../../constants';

import { TYPE } from '#components/Select/constants';
import { identity } from '#utils/functions';
import Select from '#components/Select';
import { errorsPropType } from '#propTypes/errors';
import { currentDate } from '#utils/date';

import { hasEventsValidation, isWeek } from './utils';

function DateRangeSelect({ errors, register, watch, setValue, onSelectWeek, mode, hasEvents, clearErrors }) {
  const reportRange = watch(FIELDS.REPORT_RANGE);
  const valueToLabel = value =>
    VALIDATE_MODE[reportRange](value) ? RANGE_TO_MAPPER[reportRange](value) : '';
  return (
    <Select
      className="relative mb-2 flex !w-[calc(100%-3px)] flex-col"
      name={FIELDS.DATES}
      label={i18next.t(`ScheduleReport:${mode}Label`)}
      register={register(FIELDS.DATES, hasEventsValidation(hasEvents, mode))}
      error={errors?.[FIELDS.DATES]?.message}
      errorClassName="!p-0 !mt-1"
      value={DEFAULT_DATES[reportRange] || currentDate()}
      setValue={setValue}
      mapValueToOption={identity}
      mode={mode}
      onDayClick={isWeek(reportRange) && onSelectWeek}
      closeOnSelect={false}
      valueToLabel={valueToLabel}
      type={TYPE.DATE}
      clearErrors={clearErrors}
    />
  );
}

DateRangeSelect.propTypes = {
  clearErrors: func,
  errors: errorsPropType,
  hasEvents: bool,
  mode: string,
  register: func,
  setValue: func,
  watch: func,
  onSelectWeek: func
};

DateRangeSelect.defaultProps = {
  hasEvents: true
};

export default DateRangeSelect;
