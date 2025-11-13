import { useDispatch, useSelector } from 'react-redux';

import Table from '#components/Table';
import { queryBuilder } from '#models/query';
import notificationsActions from '#redux/Notifications/actions';
import { CASES_TYPES, COLLECTIONS } from '#constants/legalCases';

import { FILTER_GROUPS, PAGE_SIZE, SEARCH_GROUP } from './constants';
import NotificationRow from './components/NotificationRow';
import { HEADER } from './header';
import styles from './styles.module.scss';

function NotificationTable() {
  const dispatch = useDispatch();
  const currentUser = useSelector(state => state.auth.currentUser);
  const { importNotifications, importNotificationsLoading } = useSelector(state => state.notifications);

  const getFiles = (query = {}) =>
    dispatch(
      notificationsActions.importNotifications({
        caseType: CASES_TYPES.PJN_FILE,
        ...queryBuilder({
          collection: COLLECTIONS.PJN_NOTIFICATIONS,
          ...query
        })
      })
    );

  return (
    <Table
      headValues={HEADER}
      files={importNotifications}
      getFiles={getFiles}
      tableRowClassName={styles.notificationRow}
      Row={NotificationRow}
      searchValues={SEARCH_GROUP}
      filters={FILTER_GROUPS}
      pageSize={PAGE_SIZE}
      className={styles.notificationsTable}
      lastUpdateDate={currentUser?.lastUpdateDate}
      filesLoading={importNotificationsLoading}
    />
  );
}

export default NotificationTable;
