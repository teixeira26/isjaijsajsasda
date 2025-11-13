import i18next from 'i18next';

import { ReactComponent as Delete } from '#assets/delete.svg';
import { ReactComponent as CloseIcon } from '#assets/close-toast.svg';
import { ReactComponent as Download } from '#assets/download-black.svg';
import { MODAL_MODE } from '#constants/modal';
import { isFile } from '#utils/file';

export const mapFileInputValue = (file, mode) =>
  mode === MODAL_MODE.CREATE && !isFile(file) ? '' : file.name;

export const getButtons = ({ index, taskId, file, hasError, deleteFile, downloadFile }) =>
  [
    {
      id: hasError ? 'cancel' : 'delete',
      onClick: () => deleteFile(index),
      Icon: hasError ? CloseIcon : Delete
    },
    {
      id: 'download',
      onClick: () => downloadFile(file, taskId),
      Icon: Download
    }
  ].map(({ id, ...props }) => ({
    id,
    label: index ? i18next.t(`Buttons:${id}`) : null,
    ...props
  }));

export const getFilesWithError = (pendingFiles, errors) => {
  const pendingIds = pendingFiles.map(file => file.id);

  return errors
    .filter(error => pendingIds.includes(error.id))
    .reduce((unique, error) => {
      const hasDuplicate = unique.some(item => item.id === error.id);
      return hasDuplicate ? unique : [...unique, error];
    }, []);
};

export const areAllFilesUploaded = (files, uploadedFiles) =>
  files.every(({ id, file }) => uploadedFiles.find(({ fileId }) => fileId === id) || !!file?.url);

const getCurrentUploadedFiles = (files, uploadedFiles) =>
  uploadedFiles.filter(({ fileId }) => files.find(({ id }) => id === fileId));

export const getFilesToUpload = (files, uploadedFiles) => {
  const currentUploadedFiles = getCurrentUploadedFiles(files, uploadedFiles);
  const previousUploadedFiles = files.reduce(
    (acc, { file, id }) => (currentUploadedFiles.find(({ fileId }) => fileId === id) ? acc : [...acc, file]),
    []
  );
  return [...currentUploadedFiles, ...previousUploadedFiles];
};
