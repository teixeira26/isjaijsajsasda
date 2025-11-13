import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';

import { ANIMATION_DURATION } from '../PJNTable/constants';

import { useModal } from '#hooks/useModal';
import { useMount } from '#hooks/useMount';
import { MODALS } from '#redux/Modal/constants';
import legalCaseActions from '#redux/LegalCases/actions';
import { LEGAL_CASE_QUERY } from '#constants/legalCases';

import { FIELDS, legalActionQuery } from './constants';
import {
  getActionAndDefaultValues,
  getButtons,
  getComponents,
  getDefaultValues,
  legalActionToOption,
  legalCasesToOption
} from './utils';
import { mapFormData } from './mappers';

export const useCreateEventModal = () => {
  const dispatch = useDispatch();
  const { selectedCases, importActions } = useSelector(state => state.cases);
  const { closeModal, modalData } = useModal(MODALS.CREATE_EVENT);
  const { action, defultValues } = useMemo(() => getActionAndDefaultValues({ ...modalData }), []);

  const formProps = useForm({
    mode: 'onSubmit',
    defaultValues: defultValues
  });

  const { handleSubmit, reset, watch, getValues } = formProps;

  useMount(() => {
    dispatch(legalCaseActions.getCases(LEGAL_CASE_QUERY));
  });

  useEffect(() => {
    const legalCaseId = getValues(FIELDS.LEGAL_CASE)?.value?.id;
    if (legalCaseId) {
      dispatch(legalCaseActions.getLegalCaseListField(legalActionQuery(legalCaseId)));
    }
  }, [watch(FIELDS.LEGAL_CASE)]);

  const legalCases = useMemo(() => selectedCases?.result?.map(legalCasesToOption), [selectedCases]);
  const legalActions = useMemo(() => importActions.map(legalActionToOption), [importActions]);

  const components = getComponents({ getValues: formProps.getValues, legalCases, legalActions });

  const resetForm = () => setTimeout(() => reset(getDefaultValues()), ANIMATION_DURATION);

  const sendEvent = data => {
    dispatch(action(mapFormData(data)));
    closeModal();
    resetForm();
  };

  const buttons = getButtons({
    onCancel: () => {
      closeModal();
      resetForm();
    },
    onSave: handleSubmit(sendEvent)
  });

  return {
    buttons,
    components,
    formProps,
    onClose: resetForm
  };
};
