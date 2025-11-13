import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';

import Table from '#components/Table';
import { queryBuilder } from '#models/query';
import CasesActions from '#redux/LegalCases/actions';
import { CASES_TYPES, COLLECTIONS, LIST_FIELD_TYPE } from '#constants/legalCases';

import NoteTableRow from './components/Row';
import { PAGE_SIZE } from './constants';
import { HEADERS } from './header';
import styles from './styles.module.scss';

function NoteTable() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { importNotes, importNotesLoading } = useSelector(state => state.cases);

  const getFiles = (query = {}) => {
    dispatch(
      CasesActions.getLegalCaseListField({
        id,
        caseType: CASES_TYPES.PJN_FILE,
        listFieldType: LIST_FIELD_TYPE.NOTES,
        ...queryBuilder({
          collection: COLLECTIONS.PJN_NOTES,
          ...query
        })
      })
    );
  };

  return (
    <div className={styles.container}>
      <Table
        headValues={HEADERS}
        Row={NoteTableRow}
        files={importNotes}
        getFiles={getFiles}
        pageSize={PAGE_SIZE}
        tableRowClassName={styles.tableRow}
        filesLoading={importNotesLoading}
      />
    </div>
  );
}

export default NoteTable;
