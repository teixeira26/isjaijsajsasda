import { func, string, bool } from 'prop-types';
import { useSelector } from 'react-redux';

import FormCheckInput from '#components/FormCheckInput';
import ToggleSwitch from '#components/ToggleSwitch';
import { defaultFunction } from '#utils/functions';
import { Spinner } from '#components/Spinner';

function NotificationsToggle({ name, label, onChange, onCardConfiguration, disabled, ...formProps }) {
  const loading = useSelector(state => state.auth.updateUserLoading);
  const handleChange = (setIsActive, isActive, setValue) => () => {
    setIsActive();
    setValue(!isActive);
    onChange?.(onCardConfiguration(!isActive) ?? formProps);
  };

  return (
    <div className="flex flex-row items-center">
      <FormCheckInput
        name={name}
        CustomCheckInput={({ isActive, setIsActive, setValue }) => (
          <ToggleSwitch
            register={formProps?.register}
            isChecked={isActive}
            disabled={disabled}
            onChange={handleChange(setIsActive, isActive, setValue)}
          />
        )}
        {...formProps}
      />
      <span className="ml-2 text-base font-bold">{label}</span>
      {loading && <Spinner className="ml-4" />}
    </div>
  );
}

NotificationsToggle.defaultProps = {
  onCardConfiguration: defaultFunction
};

NotificationsToggle.propTypes = {
  disabled: bool,
  label: string,
  name: string,
  onCardConfiguration: func,
  onChange: func
};

export default NotificationsToggle;
