import i18next from 'i18next';
import { arrayOf, func } from 'prop-types';

import { FIELDS } from '../../constants';

import { TYPE } from '#components/Select/constants';
import Select from '#components/Select';
import { optionPropTypes } from '#propTypes/option';

function ReportRangeSelect({ register, options, setValue, watch }) {
  return (
    <Select
      name={FIELDS.REPORT_RANGE}
      className="relative mb-2 flex !w-[calc(100%-3px)] flex-col"
      label={i18next.t('ScheduleReport:reportRange')}
      register={register(FIELDS.REPORT_RANGE)}
      type={TYPE.SINGLE_OPTION}
      setValue={setValue}
      options={options}
      value={watch(FIELDS.REPORT_RANGE)}
      showError={false}
      translationKey="Dates"
    />
  );
}

ReportRangeSelect.propTypes = {
  options: arrayOf(optionPropTypes),
  register: func,
  setValue: func,
  watch: func
};

export default ReportRangeSelect;
