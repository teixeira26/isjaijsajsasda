import { func, string } from 'prop-types';
import { useState } from 'react';
import { useSelector } from 'react-redux';

import NotificationsToggle from '../NotificationsToggle';

import FormCheckboxGroup from '#components/FormChecboxGroup';
import { defaultFunction } from '#utils/functions';

import { NOTIFICATIONS_OPTIONS } from './constants';

function NotificationsProceedings({ name, categoryName, onChange, ...formProps }) {
  const loading = useSelector(state => state.auth.updateUserLoading);
  const [disabled, setDisabled] = useState(!formProps?.getValues()?.actionsNotifications?.allFiles?.isActive);
  const updateValues = () => {
    onChange?.(formProps);
    setDisabled(!formProps?.getValues()?.actionsNotifications?.allFiles?.isActive);
  };

  return (
    <div className="grid gap-y-4">
      <div className="flex items-center gap-x-4">
        <NotificationsToggle
          onChange={updateValues}
          name={`${name}.${categoryName}.isActive`}
          disabled={loading}
          {...formProps}
        />
      </div>
      <FormCheckboxGroup
        handleChange={updateValues}
        name={`${name}.${categoryName}.statesToNotify`}
        options={NOTIFICATIONS_OPTIONS}
        containerClassName="grid gap-y-4"
        disabled={disabled || loading}
        disabledClassName={
          !loading &&
          'data-[checked=true]:!border-0 data-[checked=true]:!bg-neutral-300 data-[checked=false]:opacity-50 cursor-default'
        }
        {...formProps}
      />
    </div>
  );
}

NotificationsProceedings.defaultProps = {
  onChange: defaultFunction,
  onProceedingsChange: defaultFunction
};

NotificationsProceedings.propTypes = {
  categoryName: string,
  name: string,
  toggleName: string,
  onChange: func,
  onProceedingsChange: func
};

export default NotificationsProceedings;
