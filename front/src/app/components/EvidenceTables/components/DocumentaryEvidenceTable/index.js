import { useSelector } from 'react-redux';
import i18next from 'i18next';

import { useImportEvidence } from '../../hooks';

import Table from '#components/Table';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

import { HEADER } from './header';
import { SEARCH_GROUP, PAGE_SIZE } from './constants';
import styles from './styles.module.scss';
import DocumentaryEvidenceRow from './components/DocumentaryEvidenceRow';

function DocumentaryEvidenceTable() {
  const { importDocumentaryEvidence, importDocumentaryEvidenceLoading: loading } = useSelector(
    state => state.cases
  );
  const { getFiles } = useImportEvidence(EVIDENCES_TYPE.DOCUMENTARY);

  return (
    <Table
      headValues={HEADER}
      files={importDocumentaryEvidence}
      getFiles={getFiles}
      Row={DocumentaryEvidenceRow}
      searchValues={SEARCH_GROUP}
      pageSize={PAGE_SIZE}
      tableRowClassName={styles.documentaryEvidenceRow}
      tableBodyClassName={styles.tableBody}
      filesLoading={loading}
      name={i18next.t('Tabs:evidence')}
    />
  );
}

export default DocumentaryEvidenceTable;
