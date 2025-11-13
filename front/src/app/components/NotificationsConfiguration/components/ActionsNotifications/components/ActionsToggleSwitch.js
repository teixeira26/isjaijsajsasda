import { bool, func } from 'prop-types';

import ToggleSwitch from '#components/ToggleSwitch';

function ActionsToggleSwitch({ isActive, setIsActive, setValue, onChange }) {
  const handleChange = () => {
    setValue(!isActive);
    setIsActive();
    onChange?.();
  };
  return <ToggleSwitch isChecked={isActive} onChange={handleChange} />;
}

ActionsToggleSwitch.propTypes = {
  isActive: bool,
  setIsActive: func,
  setValue: func,
  onChange: func
};

export default ActionsToggleSwitch;
