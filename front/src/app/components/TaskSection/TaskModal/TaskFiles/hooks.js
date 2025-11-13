import { useState, useRef, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

import { useArray } from '#hooks/useArray';
import { isEmptyElement } from '#utils/array';
import * as FileService from '#services/FileService';
import { downloadFile } from '#utils/file';

import { mapFileInputValue } from './File/utils';

export const useAddAttachments = ({ name, mode, formProps, handleOpen }) => {
  const ref = useRef();
  const [acceptedTypes, setAcceptedTypes] = useState([]);
  const { setValue, getValues } = formProps;
  const { values, push, removeByIndex } = useArray(getValues(name));
  const [selectedValue, setSelectedValue] = useState();
  const [attachmentClick, setAttachmentClick] = useState(false);

  useEffect(() => {
    setValue(name, values);
  }, [values]);

  const setFile = newFile => push({ id: uuidv4(), file: newFile });

  const deleteFile = index => removeByIndex(index);

  const getSignedUrlFromOriginal = async (file, taskId) => {
    const { url, type } = file;
    const urlArray = url?.split('/');
    const fileName = urlArray[urlArray.length - 1];
    const res = await FileService.getSignedUrl({
      filename: fileName,
      extension: type.split('/')[1],
      entity: 'tasks',
      entityId: taskId
    });

    return res?.data;
  };

  const downloadTaskFile = async (file, taskId) => {
    const data = await getSignedUrlFromOriginal(file, taskId).then(signedUrl =>
      fetch(signedUrl).then(res => res?.blob())
    );
    downloadFile(data, file.name);
  };

  const handleOnClick = () => {
    ref.current.click();
  };

  const handleOnChange = e => {
    const file = e.target.files[0];
    setFile(file);
    e.target.value = null;
  };

  const inputValueMapper = value => mapFileInputValue(value?.file, mode);

  const handleSelectOption = option => () => {
    setSelectedValue(option);
    setAcceptedTypes(option.value);
    setAttachmentClick(true);
    handleOpen();
    setSelectedValue();
  };

  useEffect(() => {
    if (!isEmptyElement(acceptedTypes) && attachmentClick) {
      handleOnClick();
      setAttachmentClick(false);
      setAcceptedTypes([]);
    }
  }, [acceptedTypes, attachmentClick]);

  return {
    ref,
    files: values,
    selectedValue,
    acceptedTypes,
    setFile,
    handleOnChange,
    deleteFile,
    inputValueMapper,
    handleSelectOption,
    downloadTaskFile
  };
};
