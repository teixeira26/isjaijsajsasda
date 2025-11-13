import { useMemo, useRef, useEffect, useState } from 'react';

import { useModal } from '#hooks/useModal';
import { useMount } from '#hooks/useMount';
import { useUnmount } from '#hooks/useUnmount';
import { MODALS } from '#redux/Modal/constants';

import { ADD_ATTACHMENT_OPTIONS_IDS } from './constants';
import { getDefaultOption } from './utils';

export const useAddAttachment = ({ name, formProps }) => {
  const { modalData, addModalData } = useModal(MODALS.EVIDENCE_UPLOAD_MODAL);
  const { register, setValue, getValues } = formProps;

  const defaultValues = useMemo(
    () => ({
      optionSelected: modalData?.[name]?.optionSelected || getDefaultOption(modalData?.mode, getValues(name)),
      file: getValues(name)
    }),
    []
  );

  const [state, setState] = useState(defaultValues);
  const ref = useRef();

  useMount(() => {
    register(name);
  });

  useEffect(() => {
    setValue(name, state.file);
  }, [state]);

  useUnmount(() => {
    if (ref.current?.value === ADD_ATTACHMENT_OPTIONS_IDS.CONTINUE) {
      addModalData({ [name]: { optionSelected: ref.current } });
      setValue(name, '');
    }
  });

  useEffect(() => {
    ref.current = state.optionSelected;
    addModalData({ [name]: state });
  }, [state]);

  const updateFile = newFile =>
    setState(prevValue => ({
      ...prevValue,
      file: newFile
    }));

  const setOptionSelected = option =>
    setState(prevValue => ({
      ...prevValue,
      optionSelected: option
    }));

  return {
    ...state,
    setFile: updateFile,
    isSelected: pdfUrl => state?.file === pdfUrl,
    setOptionSelected
  };
};
