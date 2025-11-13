import { MODALS } from '#redux/Modal/constants';
import { MODAL_MODE } from '#constants/modal';

import { useModal } from './useModal';

export const useUpdateEvidence = ({ evidence, getFiles }) => {
  const { openModalWithData } = useModal(MODALS.EVIDENCE_UPLOAD_MODAL);
  return () => openModalWithData({ evidence, mode: MODAL_MODE.EDIT, getFiles });
};
