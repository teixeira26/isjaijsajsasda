import { string } from 'prop-types';
import i18next from 'i18next';
import { useMemo } from 'react';

import Stepper from '#components/Stepper';
import { TYPE as STEP_TYPE } from '#components/Stepper/constants';
import ButtonsContainer from '#components/ButtonsContainer';
import CustomModal from '#components/CustomModal';
import { MODALS } from '#redux/Modal/constants';

import styles from './styles.module.scss';
import { getSteps, getFirtsStepId, stepsDataCompleter } from './utils';
import { getStepComponents } from './steps';
import { useEvidenceUpload, useEvidenceUploadForm } from './hooks';
import FormWrapper from './components/FormWrapper';
import { INPUTS_IDS } from './constants';

function EvidenceUploadModal({ tableEvidenceType }) {
  const { handleSubmit, formProps, evidenceType, reset, action } = useEvidenceUploadForm({
    tableEvidenceType,
    evidenceTypeKey: INPUTS_IDS.EVIDENCE_TYPE
  });

  const steps = getSteps(evidenceType || tableEvidenceType);

  const { onCloseModal, currentStep, buttons, isFirstStep, participants } = useEvidenceUpload({
    steps,
    evidenceType: evidenceType || tableEvidenceType,
    firstStep: getFirtsStepId(steps),
    resetForm: reset,
    handleSubmit,
    errors: formProps?.formState?.errors,
    action,
    trigger: formProps?.trigger
  });

  const stepComponents = useMemo(
    () =>
      stepsDataCompleter(
        getStepComponents({
          evidenceType,
          participants
        })[currentStep] || []
      ),
    [currentStep, evidenceType]
  );

  return (
    <CustomModal
      modal={MODALS.EVIDENCE_UPLOAD_MODAL}
      className={styles.modalContainer}
      onClose={onCloseModal}
      title={i18next.t(`EvidenceUploadTitles:${isFirstStep ? 'addEvidence' : evidenceType}`)}
      titleClassName={styles.modalTitle}
      headerClassName={styles.modalHeader}
      shouldCloseOnOverlayClick={false}>
      <Stepper
        className={styles.stepperContainer}
        selectedStep={currentStep}
        steps={steps}
        type={STEP_TYPE.UBUNTU_STEP}
      />
      <div className={styles.body}>
        <FormWrapper inputComponents={stepComponents} {...formProps}>
          <ButtonsContainer containerClassName={styles.buttonsContainer} buttons={buttons} />
        </FormWrapper>
      </div>
    </CustomModal>
  );
}

EvidenceUploadModal.propTypes = {
  tableEvidenceType: string
};

export default EvidenceUploadModal;
