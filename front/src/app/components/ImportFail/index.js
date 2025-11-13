import { useMemo } from 'react';
import i18next from 'i18next';
import { func, bool } from 'prop-types';

import IconButton from '../IconButton';

import { ReactComponent as ErrorIcon } from '#assets/input-error.svg';
import { useDropDown } from '#hooks/useDropDown';

import styles from './styles.module.scss';
import { getRows } from './constants';

function ImportFail({ onCancel, onRetry, fileNotFound }) {
  const { isOpen, handleOpen, dropDownRef } = useDropDown();

  const rows = useMemo(() => getRows(onCancel, onRetry, fileNotFound), [fileNotFound]);

  return (
    <div className={styles.container}>
      <IconButton key="importFail" label={i18next.t('ImportFail:importError')} onClick={handleOpen}>
        <ErrorIcon className={styles.errorIcon} />
      </IconButton>
      {isOpen && (
        <div ref={dropDownRef} className={styles.optionsContainer}>
          {rows.map(({ id, rowClassName, Component }) => (
            <div className={rowClassName} key={id}>
              <Component />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

ImportFail.propTypes = {
  fileNotFound: bool,
  onCancel: func,
  onRetry: func
};

export default ImportFail;
