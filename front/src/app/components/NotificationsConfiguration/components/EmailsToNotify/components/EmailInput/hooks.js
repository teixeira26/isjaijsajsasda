import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { getUserEmail } from '#models/user';
import { getError } from '#components/MappingFormInput/utils';
import { useToggle } from '#hooks/useToggle';

import { buttonsCompleter, getButtons, getOnEditButtons, getValidations } from './utils';

export const useEmailInput = ({ name, getEmails, remove, onSave, formProps }) => {
  const { register, setValue, watch, getValues, trigger, formState, clearErrors } = formProps;
  const getInputValue = () => getValues(name);
  const [currentValue, setCurrentValue] = useState(getInputValue());
  const [isEditing, setIsEditing] = useToggle(!currentValue);
  const { currentUser } = useSelector(state => state.auth);

  const registerProps = useMemo(() => register(name, getValidations(getEmails)), []);

  const onCancel = () => {
    if (currentValue) {
      setValue(name, currentValue);
      clearErrors(name);
      setIsEditing();
    } else {
      remove();
    }
  };

  const updateCurrentValue = () => {
    setCurrentValue(getInputValue());
    setIsEditing();
  };

  const saveEmail = () => {
    onSave?.();
    return getInputValue() ? updateCurrentValue() : remove();
  };

  const handleSave = async () => {
    const isValid = await trigger(name);
    return isValid && saveEmail();
  };

  const canEditOrRemove = getUserEmail(currentUser) !== getInputValue();

  const buttons =
    canEditOrRemove &&
    buttonsCompleter(
      isEditing
        ? getOnEditButtons({ onSave: handleSave, onCancel })
        : getButtons({ onEdit: setIsEditing, onDelete: remove })
    );

  return {
    buttons: buttons || [],
    registerProps,
    isEditing,
    value: watch(name),
    error: getError(formState.errors, name)
  };
};
