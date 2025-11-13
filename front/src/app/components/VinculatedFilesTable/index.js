import { useSelector, useDispatch } from 'react-redux';
import { useParams } from 'react-router';
import i18next from 'i18next';

import Table from '#components/Table';
import { queryBuilder } from '#models/query';
import { useImportFile } from '#hooks/useImportFile';
import legalCasesActions from '#redux/LegalCases/actions';
import { CASES_TYPES, COLLECTIONS, LIST_FIELD_TYPE } from '#constants/legalCases';

import VinculatedFilesRow from './components/VinculatedFilesRow';
import { PAGE_SIZE, HEADERS, FILTER_GROUPS, SEARCH_GROUP } from './constants';
import styles from './styles.module.scss';

function VinculatedFilesTable() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { importInvolvedFiles, importInvolvedFilesLoading } = useSelector(state => state.cases);
  const { setFileToImport, cancelFileImport } = useImportFile(legalCasesActions.updateInvolvedFile);

  const getFiles = (query = {}) =>
    dispatch(
      legalCasesActions.getInvolvedFiles({
        id,
        caseType: CASES_TYPES.PJN_FILE,
        listFieldType: LIST_FIELD_TYPE.INVOLVED_FILES,
        ...queryBuilder({
          collection: COLLECTIONS.INVOLVED_FILES,
          ...query
        })
      })
    );

  return (
    <>
      <Table
        headValues={HEADERS}
        Row={VinculatedFilesRow}
        files={importInvolvedFiles}
        filters={FILTER_GROUPS}
        searchValues={SEARCH_GROUP}
        getFiles={getFiles}
        tableRowClassName={styles.vinculatedFilesRow}
        tableBodyClassName={styles.tableBody}
        setFileToImport={setFileToImport}
        cancelFileImport={cancelFileImport}
        pageSize={PAGE_SIZE}
        name={i18next.t('VinculatedFilesTable:name')}
        filesLoading={importInvolvedFilesLoading}
      />
    </>
  );
}

export default VinculatedFilesTable;
