import i18next from 'i18next';
import { Trans } from 'react-i18next';
import { useSelector } from 'react-redux';
import { capitalize } from '@Zerf-dev/utils';
import { useMemo } from 'react';

import ButtonsContainer from '../ButtonsContainer';

import { ReactComponent as InfoDisabled } from '#assets/question-mark-disabled.svg';
import { ReactComponent as Info } from '#assets/question-mark-enable.svg';
import CustomModal from '#components/CustomModal';
import { MODALS } from '#redux/Modal/constants';
import { BULLET_TYPES } from '#screens/Profile/components/NotificationsInformation/constants';

import styles from './styles.module.scss';
import { CONFIGURATIONS_TYPES, getConfigurations } from './constants';
import { useNotificationConfigurationModal } from './hooks';
import { mapGeneralNotificationsConfig } from './mappers';
import { getGeneralConfigLabel, getGeneralConfigStatus } from './utils';
import CardsNotification from './components/CardsNotifications';

function NotificationConfigurationModal() {
  const {
    buttons,
    formProps,
    isOpen,
    closeModal,
    number,
    particularNotificationConfig,
    isFavorite,
    resetGeneralConfig,
    isResettingGeneralConfig,
    onChange,
    editGeneralConfiguration
  } = useNotificationConfigurationModal();
  const currentUser = useSelector(state => state.auth.currentUser);
  // eslint-disable-next-line id-length
  const mappedGeneralNotificationsConfig = useMemo(
    () =>
      currentUser?.role?.roleFields?.notificationsConfiguration &&
      mapGeneralNotificationsConfig(currentUser?.role?.roleFields?.notificationsConfiguration, isFavorite),
    [currentUser]
  );

  return (
    <CustomModal
      className={styles.modalContainer}
      title={i18next.t('NotificationConfigurationModal:title')}
      titleClassName={styles.modalTitle}
      modal={MODALS.NOTIFICATION_CONFIGURATION}
      isOpen={isOpen}
      onClose={closeModal}
      headerClassName="!mb-2 !mt-0"
      hideCloseButton
      shouldCloseOnOverlayClick={false}>
      <form className="mb-6 flex w-full flex-col gap-6 px-8">
        <span className="text-center">
          <Trans
            i18n={i18next}
            i18nKey="NotificationConfigurationModal:description"
            values={{
              number,
              configuration: i18next.t(
                `NotificationConfigurationModal:${
                  particularNotificationConfig && !isResettingGeneralConfig
                    ? CONFIGURATIONS_TYPES.PARTICULAR
                    : getGeneralConfigLabel(isFavorite)
                }Config`
              )
            }}
            components={{ bold: <strong /> }}
          />
        </span>
        <CardsNotification
          name={BULLET_TYPES.GENERAL_CONFIGURATION}
          buttonText={i18next.t('NotificationConfigurationModal:edit')}
          onClick={editGeneralConfiguration}
          onChange={resetGeneralConfig}
          defaultValue={isResettingGeneralConfig}
          title={`${capitalize(
            i18next.t('NotificationConfigurationModal:generalConfig')
          )} ${getGeneralConfigStatus(isResettingGeneralConfig)}`}
          {...formProps}
        />
        <div className="flex max-h-[416px] flex-col gap-6 overflow-auto">
          {getConfigurations(particularNotificationConfig, mappedGeneralNotificationsConfig).map(
            ({ id, name, mainTitle, InputComponent, ...props }) => (
              <div key={id} className="rounded border border-neutral-300">
                <h3 className="h-14 w-full rounded-t bg-aqua-200 px-4 py-3 font-barlow text-xl font-bold text-primary-300">
                  {mainTitle}
                </h3>
                <InputComponent
                  name={name}
                  onChange={onChange(name)}
                  disabled={isResettingGeneralConfig}
                  IconComponent={isResettingGeneralConfig ? InfoDisabled : Info}
                  {...props}
                  {...formProps}
                />
              </div>
            )
          )}
        </div>
        <ButtonsContainer containerClassName={styles.buttonsContainer} buttons={buttons} />
      </form>
    </CustomModal>
  );
}

export default NotificationConfigurationModal;
