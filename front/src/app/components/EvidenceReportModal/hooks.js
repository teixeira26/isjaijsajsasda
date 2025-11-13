import { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';
import i18next from 'i18next';

import casesActions from '#redux/LegalCases/actions';
import { MODALS } from '#redux/Modal/constants';
import { useDefinePDFFonts } from '#hooks/useDefinePDFFonts';
import { useModal } from '#hooks/useModal';
import { useParticipants } from '#hooks/useParticipants';
import { downloadFile } from '#utils/file';

import { createAllPDF, createPDF, getRequestParams } from './utils';

export const useEvidenceReportModal = () => {
  useDefinePDFFonts();
  const dispatch = useDispatch();
  const { closeModal } = useModal(MODALS.EVIDENCE_REPORT_MODAL);
  const { id } = useParams();
  const evidenceByPart = useSelector(state => state.cases.evidenceByPart);
  const currentCase = useSelector(state => state.cases.currentCase);

  const participantsOptions = useParticipants();
  const allPartsOption = { label: i18next.t('EvidenceReport:allParts'), value: 'all' };
  const participants = [allPartsOption, ...participantsOptions];

  const [part, setPart] = useState();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const partLabel = useMemo(() => participantsOptions?.find(option => option.value === part)?.label, [part]);
  const isAllParts = useMemo(() => part === allPartsOption.value, [part]);

  const resetError = () => setError('');

  const onSelect = option => {
    resetError();
    setLoading(true);
    setPart(option);
  };

  const onSubmit = async () => {
    if (part) {
      setLoading(true);
      const createPDFAction = isAllParts ? createAllPDF : createPDF;
      const pdfBlob = await createPDFAction({
        part,
        partLabel,
        participantsOptions,
        evidenceByPart,
        currentCase
      });
      downloadFile(pdfBlob, `${i18next.t('EvidenceReport:pdfTitle')}.pdf`);
      setLoading(false);
      closeModal();
      return resetError();
    }
    return setError(i18next.t('EvidenceReport:error'));
  };

  useEffect(() => {
    dispatch(
      casesActions.getEvidenceFilesByPart(getRequestParams(id, part, isAllParts), () => {
        setLoading(false);
      })
    );
  }, [part]);

  return {
    onSubmit,
    loading,
    setPart: onSelect,
    participants,
    error
  };
};
