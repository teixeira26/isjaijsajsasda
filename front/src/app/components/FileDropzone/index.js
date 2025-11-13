import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import i18next from 'i18next';
import { arrayOf, func, instanceOf, string } from 'prop-types';

import FileUploadIcon from '#assets/cloud-upload.svg';

import styles from './styles.module.scss';

function FileDropzone({ handleDrop, types, file }) {
  const onDrop = useCallback(files => handleDrop(files[0]), [handleDrop]);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: types,
    multiple: false
  });

  const inputProps = getInputProps();
  const rootProps = getRootProps();
  return file ? (
    <div>
      <span>{file?.name}</span>
    </div>
  ) : (
    <div className={styles.dropZoneContainer}>
      <button type="button" className={styles.dropZone} {...rootProps}>
        <input className={styles.dropZoneInput} {...inputProps} />
        <img src={FileUploadIcon} className={styles.uploadImg} />
        <span className={styles.title}>
          {i18next.t(`FileDropzone:${isDragActive ? 'dropHere' : 'dragOrClick'}`)}
        </span>
      </button>
      <div className={styles.dropzoneFooter}>
        <h4 className={styles.footerText}>{i18next.t('FileDropzone:supportedFormats')}</h4>
        <div className={styles.typesContainer}>
          {types?.map(type => (
            <span key={type} className={styles.typeLabel}>
              {type}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

FileDropzone.propTypes = {
  handleDrop: func.isRequired,
  title: string.isRequired,
  types: arrayOf(string).isRequired,
  file: instanceOf(File)
};

export default FileDropzone;
