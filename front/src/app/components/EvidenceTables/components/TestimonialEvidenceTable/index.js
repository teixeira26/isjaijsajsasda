import { useSelector } from 'react-redux';
import i18next from 'i18next';

import { useImportEvidence } from '../../hooks';

import Table from '#components/Table';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

import TestimonialEvidenceRow from './components/TestimonialEvidenceRow';
import { SEARCH_GROUP, FILTER_GROUP, PAGE_SIZE } from './constants';
import { HEADER } from './header';
import styles from './styles.module.scss';

function TestimonialEvidenceTable() {
  const { importTestimonyEvidence, importTestimonyEvidenceLoading } = useSelector(state => state.cases);
  const { getFiles } = useImportEvidence(EVIDENCES_TYPE.TESTIMONY);
  return (
    <Table
      headValues={HEADER}
      files={importTestimonyEvidence}
      getFiles={getFiles}
      Row={TestimonialEvidenceRow}
      searchValues={SEARCH_GROUP}
      filters={FILTER_GROUP}
      pageSize={PAGE_SIZE}
      tableRowClassName={styles.testimonialEvidenceRow}
      tableBodyClassName={styles.tableBody}
      filesLoading={importTestimonyEvidenceLoading}
      name={i18next.t('Tabs:evidence')}
    />
  );
}

export default TestimonialEvidenceTable;
