/* eslint-disable max-statements */
import { useDispatch, useSelector } from 'react-redux';
import { useMemo, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import i18next from 'i18next';
import { isEmptyObject } from '@Zerf-dev/utils';

import CasesActions from '#redux/LegalCases/actions';
import FileActions from '#redux/File/actions';
import { LEGAL_CASE_QUERY } from '#constants/legalCases';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import { getSections } from '#components/FileDetails/components/FileInformation/components/FindAssignee/utils';
import { useArray } from '#hooks/useArray';
import { MODAL_MODE } from '#constants/modal';
import { isEmptyElement } from '#utils/array';
import { MAX_FILE_SIZE } from '#constants/files';
import { useMount } from '#hooks/useMount';
import { legalActionToOption, legalCasesToOption } from '#components/CreateEventModal/utils';
import { legalActionQuery } from '#components/CreateEventModal/constants';
import { ANIMATION_DURATION } from '#components/PJNTable/constants';
import { isStartDateGreater } from '#utils/date';

import { mapFormData } from './mappers';
import {
  getActionAndDefaultValues,
  getButtons,
  getComponents,
  getHeaderComponents,
  getTitleStatusComponents
} from './utils';
import { FIELDS } from './constants';
import { areAllFilesUploaded, getFilesToUpload, getFilesWithError } from './TaskFiles/File/utils';

export const useTaskModal = (status, legalCase) => {
  const { closeModal, modalData, isOpen } = useModal(MODALS.TASK_MODAL);
  const currentUser = useSelector(state => state.auth.currentUser);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);

  const dispatch = useDispatch();

  const loading = useSelector(state => state.tasks.taskLoading);
  const uploadImageLoading = useSelector(state => state.s3.uploadImageLoading);
  const { selectedCases, importActions } = useSelector(state => state.cases);

  const [formData, setFormData] = useState(null);
  const [filesToUpload, setFilesToUpload] = useState(0);

  const { values: uploadedFiles, push: addUploadedFile, resetArray: emptyUploadedFiles } = useArray([]);
  const { values: uploadErrors, push: addUploadError, resetArray: emptyUploadedErrors } = useArray([]);

  const mode = useMemo(() => modalData?.mode || MODAL_MODE.CREATE, [modalData]);

  const { action, defaultValues } = useMemo(
    () => getActionAndDefaultValues({ currentUser, currentWorkspace, status, legalCase, ...modalData }),
    [status, legalCase, modalData, currentUser?.workspace, currentWorkspace?.id]
  );

  const formProps = useForm({
    mode: 'onSubmit',
    defaultValues
  });

  const { handleSubmit, reset, resetField, clearErrors, getValues, setError, watch } = formProps;

  useMount(() => {
    dispatch(CasesActions.getCases(LEGAL_CASE_QUERY));
  });

  useEffect(() => {
    const legalCaseId = getValues(FIELDS.LEGAL_CASE)?.value?.id;
    if (legalCaseId) {
      resetField(FIELDS.LEGAL_ACTION);
      dispatch(CasesActions.getLegalCaseListField(legalActionQuery(legalCaseId)));
    }
  }, [watch(FIELDS.LEGAL_CASE)]);

  const legalCases = useMemo(() => selectedCases?.result?.map(legalCasesToOption), [selectedCases]);
  const legalActions = useMemo(() => importActions.map(legalActionToOption), [importActions]);

  const headerComponents = getHeaderComponents(getValues);

  const components = getComponents(getValues);

  const titleStatusComponents = getTitleStatusComponents({ clearErrors, getValues });

  const [accumulator, setAccumulator] = useState(0);
  useEffect(() => {
    if (isOpen && accumulator <= 2) {
      reset(defaultValues);
      setAccumulator(prev => prev + 1);
    }
  }, [isOpen, accumulator, defaultValues]);

  const resetForm = () => {
    setAccumulator(0);
    setFilesToUpload(0);
    setFormData(null);
    emptyUploadedFiles();
    emptyUploadedErrors();
    setTimeout(() => reset(defaultValues, ANIMATION_DURATION));
  };

  const handleUploadFile = ({ id, file, url }) => {
    setFilesToUpload(prev => prev + 1);
    addUploadedFile({
      url,
      fileId: id,
      uploadDate: new Date(),
      type: file.type,
      name: file.name
    });
  };

  const handleUploadError = ({ id, error }) => {
    setFilesToUpload(prev => prev + 1);
    addUploadError({ id, error });
  };

  const handleTaskSubmit = data => {
    dispatch(action(mapFormData(data)));
    closeModal();
    resetForm();
  };

  const sendEvent = data => {
    const { startDate, endDate } = data;
    if (!isEmptyObject(startDate) && !isEmptyObject(endDate) && isStartDateGreater(startDate, endDate)) {
      return setError(FIELDS.END_DATE, { message: i18next.t('TaskModal:invalidEndDate'), type: 'validate' });
    }
    if (!data?.files || isEmptyElement(data?.files)) {
      return handleTaskSubmit(data);
    }
    const pendingFiles = data?.files?.filter(
      ({ id, file }) => !uploadedFiles.find(({ fileId }) => fileId === id) && !file?.url
    );
    setFormData({ ...data, pendingFiles });
    return pendingFiles?.forEach(({ id, file }) =>
      file.size > MAX_FILE_SIZE
        ? handleUploadError({ id, error: i18next.t('TaskModal:fileSizeError') })
        : dispatch(
            FileActions.uploadFile({
              file,
              onSuccess: uploadedFile => handleUploadFile({ id, file, url: uploadedFile }),
              onFailure: () => handleUploadError({ id })
            })
          )
    );
  };

  useEffect(() => {
    if (filesToUpload === formData?.pendingFiles?.length) {
      if (areAllFilesUploaded(formData?.files, uploadedFiles)) {
        const files = getFilesToUpload(formData?.files, uploadedFiles);
        handleTaskSubmit({ ...formData, files });
      } else {
        const errorFiles = getFilesWithError(formData?.pendingFiles, uploadErrors);
        setError(FIELDS.FILES, { type: 'upload', message: errorFiles });
      }
      setFilesToUpload(0);
    }
  }, [filesToUpload, formData]);

  const onSave = event => {
    event.preventDefault();
    clearErrors(FIELDS.END_DATE);
    clearErrors(FIELDS.FILES);
    handleSubmit(sendEvent)(event);
  };

  const buttons = getButtons({
    onCancel: () => {
      closeModal();
      resetForm();
    },
    onSave,
    loading: loading || uploadImageLoading
  });

  return {
    buttons,
    headerComponents,
    components,
    titleStatusComponents,
    formProps,
    clearErrors,
    getValues,
    loading,
    mode,
    legalCases,
    legalActions
  };
};

export const useTaskAssignees = ({ mode, watch, name, setValue, getValues }) => {
  const defaultValue = useMemo(() => watch(name), []);
  const { values, push, removeByKey, resetArray } = useArray(defaultValue);

  const [disabled, setDisabled] = useState(false);

  useEffect(() => {
    setValue(name, values);
  }, [values]);

  const handleDeleteAssignee = assigneeId => {
    removeByKey(assigneeId, 'id');
  };

  const handleAddAssignee = (assigneeId, assigneeData) => {
    push({
      id: assigneeId,
      ...assigneeData
    });
  };

  useEffect(() => {
    const legalCaseId = getValues(FIELDS.LEGAL_CASE)?.value?.id;
    setDisabled(!legalCaseId);
    if (legalCaseId && mode === MODAL_MODE.CREATE) {
      resetArray();
      setValue(FIELDS.CASE_ASSIGNEES, getValues(FIELDS.LEGAL_CASE)?.value?.assignees);
    }
  }, [watch(FIELDS.LEGAL_CASE)]);

  const sections = useMemo(() => {
    const notAssignees = getValues(FIELDS.CASE_ASSIGNEES)?.filter(
      ({ id }) => !values?.some(({ id: assigneeId }) => assigneeId === id)
    );
    return getSections({
      assignees: values,
      notAssignees,
      deleteAssignee: handleDeleteAssignee,
      addAssignee: handleAddAssignee
    });
  }, [values, watch(FIELDS.LEGAL_CASE), watch(FIELDS.CASE_ASSIGNEES)]);

  return {
    values,
    sections,
    disabled
  };
};
