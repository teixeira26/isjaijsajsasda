import i18next from 'i18next';
import { lastItemArray } from '@Zerf-dev/utils';

import ActionTable from '../ActionsTable';

import UploadFileInput from '#components/UploadFileInput';
import { isFile } from '#utils/file';
import { isURL } from '#utils/validations';
import { MODAL_MODE } from '#constants/modal';
import { UBUNTU_EXTERNAL_FILES_PATH, UBUNTU_FILES_PATH } from '#constants/urls';

import { ADD_ATTACHMENT_OPTIONS, ADD_ATTACHMENT_OPTIONS_IDS } from './constants';
import styles from './styles.module.scss';

export const getFileInputValue = file =>
  isFile(file)
    ? file.name
    : isURL(file) && file?.includes(UBUNTU_EXTERNAL_FILES_PATH)
    ? lastItemArray(file.split('/'))
    : '';

export const mapFileInputValue = (file, mode) =>
  mode === MODAL_MODE.CREATE && !isFile(file) ? '' : getFileInputValue(file);

export const getComponent = ({
  isSelected,
  file,
  setFile,
  mode = MODAL_MODE.CREATE,
  isDigitalDocument = false,
  getRequestParamsQuery
}) => ({
  [ADD_ATTACHMENT_OPTIONS_IDS.UBUNTU]: (
    <ActionTable
      rowAditionalProps={{ setFile, isSelected, isDigitalDocument }}
      getRequestParamsQuery={getRequestParamsQuery}
    />
  ),
  [ADD_ATTACHMENT_OPTIONS_IDS.EXTERNAL_DEVICE]: (
    <UploadFileInput
      onChange={setFile}
      defaultValue={file}
      label={i18next.t('UploadFileInput:label')}
      placeholder={i18next.t('UploadFileInput:placeholder')}
      containerClass={styles.uploadFile}
      inputValueMapper={value => mapFileInputValue(value, mode)}
    />
  )
});

const getExteneralDeviceOptionKey = value =>
  value.includes(UBUNTU_EXTERNAL_FILES_PATH)
    ? ADD_ATTACHMENT_OPTIONS_IDS.EXTERNAL_DEVICE
    : ADD_ATTACHMENT_OPTIONS_IDS.CONTINUE;

export const getAddAttachmentOption = (value = '') => {
  const key = value.includes(UBUNTU_FILES_PATH)
    ? ADD_ATTACHMENT_OPTIONS_IDS.UBUNTU
    : getExteneralDeviceOptionKey(value);
  return ADD_ATTACHMENT_OPTIONS[key];
};

export const getDefaultOption = (modalMode = MODAL_MODE.CREATE, file) =>
  modalMode === MODAL_MODE.CREATE
    ? ADD_ATTACHMENT_OPTIONS[ADD_ATTACHMENT_OPTIONS_IDS.UBUNTU]
    : getAddAttachmentOption(file);
