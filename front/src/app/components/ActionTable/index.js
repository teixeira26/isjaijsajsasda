import { useParams } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { useRef } from 'react';
import { func, string } from 'prop-types';
import i18next from 'i18next';

import Table from '#components/Table';
import { queryBuilder } from '#models/query';
import { useMount } from '#hooks/useMount';
import CasesActions from '#redux/LegalCases/actions';
import { CASES_TYPES, COLLECTIONS, LIST_FIELD_TYPE } from '#constants/legalCases';
import { ORDER } from '#constants/order';

import styles from './styles.module.scss';
import ActionsTableRow from './components/ActionsTableRow';
import {
  HEADERS,
  SEARCH_GROUP,
  FILTER_GROUPS,
  PAGE_SIZE,
  TIME_TO_REMOVE_QUERY,
  INITIAL_ORDER
} from './constants';

function ActionTable({ actionId, setActionId, lastActionsUpdateDate }) {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { importActions } = useSelector(state => state.cases);
  const ref = useRef(null);

  useMount(() => {
    if (actionId) {
      ref.current.scrollIntoView();
    }
    setTimeout(() => setActionId(''), TIME_TO_REMOVE_QUERY);
  });

  const getFiles = (query = {}) => {
    const queryWithOrderId = { ...query, sortQuery: { ...query.sortQuery, orderId: ORDER.DESC } };
    dispatch(
      CasesActions.getLegalCaseListField({
        id,
        caseType: CASES_TYPES.PJN_FILE,
        listFieldType: LIST_FIELD_TYPE.ACTIONS,
        ...queryBuilder({
          collection: COLLECTIONS.PJN_ACTIONS,
          ...queryWithOrderId
        })
      })
    );
  };
  const currentCase = useSelector(state => state.cases.currentCase);

  return (
    <div ref={ref} className={styles.container}>
      <Table
        Row={ActionsTableRow}
        headerClassName="!h-20"
        headValues={HEADERS}
        filters={FILTER_GROUPS}
        files={importActions}
        pageSize={PAGE_SIZE}
        getFiles={getFiles}
        tableRowClassName={styles.tableRow}
        tableBodyClassName={styles.tableBody}
        searchValues={SEARCH_GROUP}
        selectedRow={actionId}
        lastUpdateDate={lastActionsUpdateDate}
        name={i18next.t('Tabs:actions')}
        initialOrder={INITIAL_ORDER}
        rowAditionalProps={{
          assignees: currentCase?.assignees
        }}
      />
    </div>
  );
}

ActionTable.propTypes = {
  actionId: string,
  lastActionsUpdateDate: string,
  setActionId: func
};

export default ActionTable;
