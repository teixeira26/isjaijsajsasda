import { push } from 'connected-react-router';
import { useDispatch } from 'react-redux';

import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';
import { MODAL_MODE } from '#constants/modal';
import { ROUTES } from '#constants/routes';

import { getHeaderComponents } from './utils';

export const useScheduleEventModal = () => {
  const dispatch = useDispatch();
  const { closeModal: closeEventModal, modalData } = useModal(MODALS.CALENDAR_EVENT);
  const { openModalWithData: openCreateEventModal } = useModal(MODALS.CREATE_EVENT);
  const { openModalWithData: openResultModal } = useModal(MODALS.RESULT_MODAL);

  const { event } = modalData;

  const closeEventModalWrapper = onClose => {
    onClose?.();
    closeEventModal();
  };

  const onEditEvent = () =>
    closeEventModalWrapper(() =>
      openCreateEventModal({
        mode: MODAL_MODE.EDIT,
        event
      })
    );

  const onDeleteEvent = () => closeEventModalWrapper(() => openResultModal({ eventId: event?.id }));

  const redirectToFileDetails = () =>
    closeEventModalWrapper(() =>
      dispatch(push(ROUTES.FILE_DETAILS.path.replace(':id', event?.legalCase?.id)))
    );

  const redirectToLegalAction = actionId => () =>
    closeEventModalWrapper(() =>
      dispatch(
        push(ROUTES.FILE_DETAILS.path.replace(':id', event?.legalCase?.id).concat(`?action=${actionId}`))
      )
    );

  const headerComponents = getHeaderComponents({
    onDeleteEvent,
    onEditEvent
  });

  return {
    headerComponents,
    redirectToFileDetails,
    redirectToLegalAction,
    event
  };
};
