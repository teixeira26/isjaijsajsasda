import { useParams } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { func, shape } from 'prop-types';

import Table from '#components/Table';
import CasesActions from '#redux/LegalCases/actions';

import styles from './styles.module.scss';
import ActionsTableRow from './components/Row';
import { HEADERS } from './header';
import { SEARCH_GROUP, PAGE_SIZE, FILTER_GROUPS } from './constants';
import { getRequestParamsNormal } from './utils';

function ActionTable({ rowAditionalProps, getRequestParamsQuery }) {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { importActions, importActionsLoading } = useSelector(state => state.cases);

  const getFiles = query => dispatch(CasesActions.getLegalCaseListField(getRequestParamsQuery(id, query)));

  return (
    <Table
      className={styles.container}
      Row={ActionsTableRow}
      headValues={HEADERS}
      headerClassName="!h-20"
      files={importActions}
      pageSize={PAGE_SIZE}
      getFiles={getFiles}
      tableRowClassName={styles.tableRow}
      tableBodyClassName={styles.tableBody}
      searchValues={SEARCH_GROUP}
      filters={FILTER_GROUPS}
      rowAditionalProps={rowAditionalProps}
      filesLoading={importActionsLoading}
    />
  );
}

ActionTable.propTypes = {
  getRequestParamsQuery: func,
  rowAditionalProps: shape({ isSelected: func, setSelectedRow: func })
};

ActionTable.defaultProps = {
  getRequestParamsQuery: getRequestParamsNormal
};

export default ActionTable;
