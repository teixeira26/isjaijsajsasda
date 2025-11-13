import { COMPONENT, COMPONENT_TO_ICON } from './constants';

export const useSelect = ({
  defaultValue,
  mapValueToOption,
  value,
  type,
  onSelect,
  setValue,
  clearErrors,
  handleOpen,
  onIconClick,
  translationKey,
  name,
  Icon
}) => {
  const handleSelect = option => {
    onSelect?.(option);
    setValue?.(name, option);
    clearErrors?.(name);
  };

  const handleOnClickIcon = () => {
    handleOpen();
    onIconClick?.();
  };

  const Component = COMPONENT[type];

  const defaultOption = defaultValue || (value && mapValueToOption(value, translationKey));

  const IconComponent = Icon || COMPONENT_TO_ICON[type];

  return { handleSelect, handleOnClickIcon, Component, defaultOption, IconComponent };
};
