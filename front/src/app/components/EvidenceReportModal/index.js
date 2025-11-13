import i18next from 'i18next';

import CustomModal from '../CustomModal';
import Select from '../Select';
import { TYPE } from '../Select/constants';
import StyledButton from '../StyledButton';

import { MODALS } from '#redux/Modal/constants';

import { useEvidenceReportModal } from './hooks';

function EvidenceReportModal() {
  const { loading, reportPDF, onSubmit, setPart, participants, error } = useEvidenceReportModal();
  return (
    <CustomModal
      modal={MODALS.EVIDENCE_REPORT_MODAL}
      className="!h-84 !w-150 gap-6 !overflow-visible rounded-lg !border-t-8 !border-solid !border-primary-300 px-8 shadow-[0_5px_10px_rgba(20,85,104,0.15)]"
      closeButtonClassName="relative pt-3"
      disableCloseButton={loading}
      headerClassName="flex flex-row !justify-end !m-0">
      <div className="mt-6 flex flex-col items-center justify-center">
        <h2 className="text-center font-barlow text-2xl font-bold text-neutral-700">
          {i18next.t('EvidenceReport:title')}
        </h2>
        <div className="flex w-full flex-col items-start justify-center gap-6 px-24 pt-6">
          <h3 className="font-barlow text-xl font-bold text-neutral-700">
            {i18next.t('EvidenceReport:choosePart')}
          </h3>
          <Select
            searchable
            type={TYPE.SINGLE_OPTION}
            options={participants}
            label={i18next.t('EvidenceReport:part')}
            disabled={loading}
            onSelect={setPart}
            error={error}
            placeholder={i18next.t('EvidenceReport:selectPart')}
          />
        </div>
        <StyledButton loading={loading || reportPDF?.loading} onClick={onSubmit}>
          {i18next.t('Buttons:download')}
        </StyledButton>
      </div>
    </CustomModal>
  );
}

export default EvidenceReportModal;
