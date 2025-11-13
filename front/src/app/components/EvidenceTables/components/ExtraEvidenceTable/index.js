import { useSelector } from 'react-redux';
import i18next from 'i18next';

import { useImportEvidence } from '../../hooks';

import Table from '#components/Table';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

import ExtraEvidenceRow from './components/ExtraEvidenceRow';
import { SEARCH_GROUP, FILTER_GROUP, PAGE_SIZE } from './constants';
import { HEADER } from './header';
import styles from './styles.module.scss';

function ExtraEvidenceTable() {
  const { importOtherEvidence, importOtherEvidenceLoading } = useSelector(state => state.cases);
  const { getFiles } = useImportEvidence(EVIDENCES_TYPE.OTHER);
  return (
    <Table
      headValues={HEADER}
      files={importOtherEvidence}
      getFiles={getFiles}
      Row={ExtraEvidenceRow}
      searchValues={SEARCH_GROUP}
      filters={FILTER_GROUP}
      pageSize={PAGE_SIZE}
      tableRowClassName={styles.extraEvidenceRow}
      tableBodyClassName={styles.tableBody}
      filesLoading={importOtherEvidenceLoading}
      name={i18next.t('Tabs:evidence')}
    />
  );
}

export default ExtraEvidenceTable;
