import i18next from 'i18next';
import { bool } from 'prop-types';
import cn from 'classnames';

import styles from '../../styles.module.scss';

import { ReactComponent as ImportFailIcon } from '#assets/import-fail-icon.svg';

function ImportFailDescription({ fileNotFound }) {
  return (
    <>
      <ImportFailIcon className={styles.importFailIcon} />
      <span className={cn('font-normal text-tuna', fileNotFound ? 'text-sm' : 'text-base')}>
        {i18next.t(`ImportFail:${fileNotFound ? 'fileNotFound' : 'title'}`)}
      </span>
    </>
  );
}

ImportFailDescription.propTypes = {
  fileNotFound: bool
};

export default ImportFailDescription;
