/* eslint-disable id-length */
import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { isObject } from '@Zerf-dev/utils';
import { push } from 'connected-react-router';

import { ANIMATION_DURATION } from '../PJNTable/constants';

import { useModal } from '#hooks/useModal';
import { areEqualObjects } from '#utils/object';
import { MODALS } from '#redux/Modal/constants';
import NotificationsActions from '#redux/Notifications/actions';
import { ROUTES } from '#constants/routes';

import { getButtons } from './utils';
import { mapGeneralNotificationsConfig } from './mappers';

export const useNotificationConfigurationModal = () => {
  const dispatch = useDispatch();
  const [isResettingGeneralConfig, setIsResettingGeneralConfig] = useState(false);
  const [loading, setLoading] = useState(false);
  const currentUser = useSelector(state => state.auth.currentUser);
  const { configurateFileNotifications } = useSelector(state => state.notifications);
  const mappedGeneralNotificationsConfig = mapGeneralNotificationsConfig(
    currentUser?.role?.roleFields?.notificationsConfiguration,
    configurateFileNotifications?.isFavorite
  );
  const particularNotificationConfig = configurateFileNotifications?.particularNotificationConfig;
  const defaultValues = particularNotificationConfig || mappedGeneralNotificationsConfig;

  const { handleSubmit, reset, ...formProps } = useForm({
    defaultValues
  });

  const resetGeneralConfig = value => {
    setIsResettingGeneralConfig(value);
    reset(mappedGeneralNotificationsConfig);
  };

  const { isOpen, closeModal, openModal } = useModal(MODALS.NOTIFICATION_CONFIGURATION);

  useEffect(() => {
    reset(defaultValues);
  }, [configurateFileNotifications]);
  useEffect(() => {
    if (configurateFileNotifications) {
      openModal();
      setIsResettingGeneralConfig(!particularNotificationConfig);
    }
  }, [configurateFileNotifications]);

  const shouldSetIsResetting = (generalConfigValue, formValue) =>
    isResettingGeneralConfig &&
    (isObject(generalConfigValue)
      ? !areEqualObjects(generalConfigValue, formValue)
      : generalConfigValue !== formValue);

  const onChange = inputName => value => {
    const generalConfigValue = mappedGeneralNotificationsConfig[inputName];
    const formValue = value ?? formProps?.getValues(inputName);
    return shouldSetIsResetting(generalConfigValue, formValue) && setIsResettingGeneralConfig(false);
  };

  const onCloseModal = () => {
    closeModal();
    setTimeout(() => {
      setLoading(false);
      reset(defaultValues);
      dispatch(NotificationsActions.configurateFileNotifications(null));
      setIsResettingGeneralConfig(false);
    }, ANIMATION_DURATION);
  };

  const getFiles = useCallback(
    () => configurateFileNotifications?.getFiles?.(onCloseModal),
    [configurateFileNotifications]
  );

  const buttons = getButtons({
    loading,
    onCancel: onCloseModal,
    onSave: handleSubmit(data => {
      setLoading(true);
      dispatch(
        isResettingGeneralConfig
          ? NotificationsActions.deleteParticularConfig(configurateFileNotifications?.fileId, getFiles)
          : NotificationsActions.updateParticularConfig(
              {
                id: configurateFileNotifications?.fileId,
                ...data
              },
              getFiles
            )
      );
    })
  });

  const editGeneralConfiguration = () => {
    onCloseModal();
    setTimeout(() => {
      dispatch(push(ROUTES.PROFILE.path));
    }, ANIMATION_DURATION);
  };

  return {
    buttons,
    formProps,
    isOpen,
    closeModal,
    resetGeneralConfig,
    onChange,
    number: configurateFileNotifications?.fileNumber,
    particularNotificationConfig,
    isFavorite: configurateFileNotifications?.isFavorite,
    isResettingGeneralConfig,
    editGeneralConfiguration
  };
};
