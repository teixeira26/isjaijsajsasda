import i18next from 'i18next';
import { arrayOf, bool, func, string } from 'prop-types';

import InputWrapper from '#components/EvidenceUploadModal/components/InputWrapper';
import Select from '#components/Select';
import { TYPE } from '#components/Select/constants';
import { identity } from '#utils/functions';

import { getOptions } from './utils';

function TaskDetails({ getValues, disableLegalCase, legalActions, legalCases, mode, ...formProps }) {
  return (
    <div className="mb-2 flex w-full flex-col items-start justify-start gap-y-1">
      <h3 className="mb-5 mt-2 font-barlow text-xl font-bold">{i18next.t('TaskModal:details')}</h3>
      {getOptions({ legalActions, legalCases, getValues, disabled: disableLegalCase }).map(
        ({ id, disabled, validation, name, ...props }) => (
          <InputWrapper
            key={id}
            name={name}
            Component={Select}
            type={TYPE.SINGLE_OPTION}
            optionToValue={identity}
            mapValueToOption={identity}
            searchable
            getValues={getValues}
            isTooltipShown={disabled}
            disabled={disabled}
            register={formProps?.register?.(name, validation)}
            label={i18next.t(`TaskCase:${name}label`)}
            placeholder={i18next.t(`TaskCase:${name}placeholder`)}
            searchPlaceHolder={i18next.t(`TaskCase:${name}searchPlaceholder`)}
            tooltip={i18next.t(`TaskCase:${name}${mode}tooltip`)}
            emptyState={i18next.t(`TaskCase:${name}noResults`)}
            showError
            {...props}
            {...formProps}
          />
        )
      )}
    </div>
  );
}

TaskDetails.propTypes = {
  disableLegalCase: bool,
  getValues: func,
  legalActions: arrayOf(),
  legalCases: arrayOf(),
  mode: string
};

TaskDetails.defaultProps = {
  disableLegalCase: false
};

export default TaskDetails;
