import i18next from 'i18next';

import styles from '../../styles.module.scss';

import { publicFilePropType } from '#propTypes/file';
import { FILE_STATUS_LABEL, STATUS_STYLES } from '#components/PJNTable/components/PJNRow/constants';
import StatusBadge from '#components/StatusBadge';

function PublicFileResult({ file }) {
  console.log('🔧 PublicFileResult - Received file:', file);
  console.log('🔧 PublicFileResult - file.status:', file?.status);
  console.log('🔧 PublicFileResult - file.cover:', file?.cover);
  console.log('🔧 PublicFileResult - file.caseType:', file?.caseType);
  return (
    <div className={styles.resultContainer}>
      <div className={styles.badgesContainer}>
        <StatusBadge
          className={styles.badge}
          value={file.status}
          statusStyles={STATUS_STYLES}
          statusLabel={FILE_STATUS_LABEL}
        />
        <StatusBadge className={styles.badge} value={i18next.t('PublicFileImport:notRelated')} />
      </div>
      <span className={styles.cover}>{file.cover}</span>
      <span className={styles.lastAction}>
        <span className={styles.lastActionText}>{i18next.t('PublicFileImport:lastAction')}</span>
        {file.lastAction}
      </span>
    </div>
  );
}

PublicFileResult.propTypes = {
  file: publicFilePropType
};

export default PublicFileResult;
