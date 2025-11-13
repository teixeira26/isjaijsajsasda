import { useSelector } from 'react-redux';
import i18next from 'i18next';

import { useImportEvidence } from '../../hooks';

import Table from '#components/Table';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

import { HEADER } from './header';
import { SEARCH_GROUP, FILTER_GROUP, PAGE_SIZE } from './constants';
import styles from './styles.module.scss';
import ExpertReportRow from './components/ExpertReportRow';

function ExpertReportTable() {
  const { importExpertEvidence, importExpertEvidenceLoading } = useSelector(state => state.cases);
  const { getFiles } = useImportEvidence(EVIDENCES_TYPE.EXPERT);

  return (
    <Table
      headValues={HEADER}
      files={importExpertEvidence}
      getFiles={getFiles}
      Row={ExpertReportRow}
      searchValues={SEARCH_GROUP}
      filters={FILTER_GROUP}
      pageSize={PAGE_SIZE}
      tableRowClassName={styles.expertReportRow}
      tableBodyClassName={styles.tableBody}
      filesLoading={importExpertEvidenceLoading}
      name={i18next.t('Tabs:evidence')}
    />
  );
}

export default ExpertReportTable;
