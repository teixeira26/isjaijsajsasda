import { useSelector } from 'react-redux';
import i18next from 'i18next';

import { useImportEvidence } from '../../hooks';

import Table from '#components/Table';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

import InformativeEvidenceRow from './components/InformativeEvidenceRow';
import { SEARCH_GROUP, FILTER_GROUP, PAGE_SIZE } from './constants';
import { HEADER } from './header';
import styles from './styles.module.scss';

function InformativeEvidenceTable() {
  const { importInformativeEvidence, importInformativeEvidenceLoading: loading } = useSelector(
    state => state.cases
  );
  const { getFiles } = useImportEvidence(EVIDENCES_TYPE.INFORMATIVE);
  return (
    <Table
      headValues={HEADER}
      files={importInformativeEvidence}
      getFiles={getFiles}
      Row={InformativeEvidenceRow}
      searchValues={SEARCH_GROUP}
      filters={FILTER_GROUP}
      pageSize={PAGE_SIZE}
      tableRowClassName={styles.informativeEvidenceRow}
      tableBodyClassName={styles.tableBody}
      filesLoading={loading}
      name={i18next.t('Tabs:evidence')}
    />
  );
}

export default InformativeEvidenceTable;
