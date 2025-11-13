import { useMemo } from 'react';

import CustomModal from '#components/CustomModal';
import { isEmptyElement } from '#utils/array';
import { MODALS } from '#redux/Modal/constants';

import styles from './styles.module.scss';
import { getComponents } from './utils';
import EventField from './components/EventField';
import { eventMapper } from './mappers';
import { useScheduleEventModal } from './hooks';

function CalendarEventModal() {
  const { headerComponents, redirectToFileDetails, redirectToLegalAction, event } = useScheduleEventModal();

  const components = useMemo(
    () => event && getComponents({ ...eventMapper(event), redirectToFileDetails, redirectToLegalAction }),
    [event]
  );

  return (
    <CustomModal
      modal={MODALS.CALENDAR_EVENT}
      className={styles.modal}
      Header={() =>
        headerComponents.map(({ id, Component, children, ...props }) => (
          <Component key={id} {...props}>
            {children}
          </Component>
        ))
      }
      headerClassName={styles.header}>
      <div className={styles.container}>
        <p className={styles.modalTitle}>{event?.title}</p>
        {!isEmptyElement(components) &&
          components.map(
            ({ hide, label, ...props }) => !hide && <EventField key={label} label={label} {...props} />
          )}
      </div>
    </CustomModal>
  );
}

export default CalendarEventModal;
