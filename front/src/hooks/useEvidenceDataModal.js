import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { MODALS } from '#redux/Modal/constants';
import legalCasesActions from '#redux/LegalCases/actions';
import { ANIMATION_DURATION } from '#components/PJNTable/constants';

import { useModal } from './useModal';

export const useEvidenceDataModal = () => {
  const dispatch = useDispatch();
  const { evidenceData } = useSelector(state => state.cases);
  const { isOpen, openModal, closeModal } = useModal(MODALS.DATA_MODAL);

  useEffect(() => {
    if (evidenceData) {
      openModal();
    }
  }, [evidenceData]);

  const setEvidenceData = data => dispatch(legalCasesActions.setEvidenceData(data));

  const onClose = () => {
    closeModal();
    setTimeout(() => setEvidenceData(null), ANIMATION_DURATION);
  };

  return {
    evidenceData: evidenceData || {},
    setEvidenceData,
    isOpen,
    onClose
  };
};
