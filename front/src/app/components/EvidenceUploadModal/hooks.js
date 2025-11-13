import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useParams } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { isEmptyObject } from '@Zerf-dev/utils';

import { useStepperWrapper } from '../StepperWrapper/hooks';

import { evidenceMapper } from '#models/evidence';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';
import { CLOSING_ANIMATION_TIME } from '#constants/animations';
import { useParticipants } from '#hooks/useParticipants';

import { getActionAndDefaultValues, getButtons } from './utils';
import { getStepComponents } from './steps';

export const useSendEvidenceData = ({ closeModal, action }) => {
  const dispatch = useDispatch();
  const { id } = useParams();

  const sendEvidence = data => {
    const { pdfsToUpload, ...evidence } = evidenceMapper(data);
    const evidenceType = data?.evidenceType?.value;
    dispatch(
      action({
        id,
        evidenceType,
        evidence,
        pdfsToUpload
      })
    );
    closeModal?.();
  };

  return { sendEvidence };
};

export const useEvidenceUpload = ({
  steps,
  firstStep,
  resetForm,
  handleSubmit,
  errors,
  action,
  evidenceType,
  trigger
}) => {
  const { closeModal } = useModal(MODALS.EVIDENCE_UPLOAD_MODAL);
  const participants = useParticipants();

  const validateGoToStep = currentStep => {
    const requiredInputs = getStepComponents({ evidenceType, participants })[currentStep].reduce(
      (acc, { components }) => [...acc, ...components.map(({ key }) => key)],
      []
    );
    return requiredInputs.every(input => !errors[input]);
  };

  const {
    currentStep,
    getNextStep,
    getPreviousStep,
    goToNextStepAction,
    goToPreviousStepAction,
    reset,
    isLastStep,
    isFirstStep
  } = useStepperWrapper({
    steps: steps.map(({ id }) => id),
    firstStep,
    validateGoToStep
  });

  const onCloseModal = () => {
    closeModal();
    setTimeout(() => {
      reset();
      resetForm();
    }, CLOSING_ANIMATION_TIME);
  };

  const { sendEvidence } = useSendEvidenceData({ closeModal: onCloseModal, action });

  const validateAndGo = goToFunc => async () => {
    await trigger();
    goToFunc();
  };

  const validateAndGoNext = validateAndGo(goToNextStepAction);

  const validateAndGoBack = validateAndGo(goToPreviousStepAction);

  const onClickNext = isLastStep() ? handleSubmit(sendEvidence) : validateAndGoNext;

  const buttons = getButtons({
    onClickNext,
    disabled: !isEmptyObject(errors),
    onClickPrevious: validateAndGoBack,
    isLastStep: isLastStep(),
    hidePreviousButton: isFirstStep()
  }).filter(button => !button.hide);

  return {
    currentStep,
    isFirstStep: isFirstStep(),
    isLastStep: isLastStep(),
    getNextStep,
    getPreviousStep,
    goToNextStep: isLastStep() ? closeModal : goToNextStepAction,
    goToPreviousStep: goToPreviousStepAction,
    onCloseModal,
    buttons,
    participants
  };
};

export const useEvidenceUploadForm = ({ tableEvidenceType, evidenceTypeKey }) => {
  const { modalData } = useModal(MODALS.EVIDENCE_UPLOAD_MODAL);
  const currentUser = useSelector(state => state.auth.currentUser);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const { action, defaultValues } = useMemo(
    () => getActionAndDefaultValues({ currentUser, currentWorkspace, tableEvidenceType, ...modalData }),
    [modalData, currentUser?.workspace, currentWorkspace?.id]
  );
  const { handleSubmit, ...formProps } = useForm({
    mode: 'onBlur',
    defaultValues
  });
  const { reset, watch } = formProps;

  return {
    formProps,
    action,
    handleSubmit,
    evidenceType: watch(evidenceTypeKey)?.value,
    reset: () =>
      reset({
        [evidenceTypeKey]: tableEvidenceType
      })
  };
};
