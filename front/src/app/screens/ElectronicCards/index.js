import { useDispatch, useSelector } from 'react-redux';
import i18next from 'i18next';
import { useMemo } from 'react';

import Table from '#components/Table';
import { queryBuilder } from '#models/query';
import notificationsActions from '#redux/Notifications/actions';
import { CASES_TYPES, COLLECTIONS } from '#constants/legalCases';
import LoadingWrapper from '#components/LoadingWrapper';
import legalCasesActions from '#redux/LegalCases/actions';
import { useMount } from '#hooks/useMount';

import { FILTER_GROUPS, PAGE_SIZE, SEARCH_GROUP } from './constants';
import { HEADER } from './header';
import CardRow from './components/CardRow';

function ElectronicCards() {
  const dispatch = useDispatch();
  const currentUser = useSelector(state => state.auth.currentUser);
  const { importedCases, importedCasesLoading } = useSelector(state => state.cases);
  const { importNotifications, importNotificationsLoading } = useSelector(state => state.notifications);

  useMount(() => {
    dispatch(legalCasesActions.getImportedCases());
  });

  const getFiles = (query = {}) => {
    const {
      filterQuery: [assignedCheck, ...filterQuery],
      ...restQuery
    } = query;
    return dispatch(
      notificationsActions.importNotifications({
        caseType: CASES_TYPES.PJN_FILE,
        assigned: !!assignedCheck?.onlyAssigned,
        ...queryBuilder({
          collection: COLLECTIONS.PJN_NOTIFICATIONS,
          filterQuery,
          ...restQuery
        })
      })
    );
  };

  const notifications = useMemo(
    () =>
      importNotifications.map(notification => {
        const isImported = importedCases?.result?.some(({ number }) => number === notification.number);
        return {
          ...notification,
          isImported,
          pdfUrl: notification.pdfUrl
        };
      }),
    [importNotifications, importedCases]
  );

  return (
    <div className="m-12 mt-18">
      <LoadingWrapper loading={!currentUser}>
        <div className="flex h-full w-full flex-col">
          <h className="relative font-barlow text-2xl font-bold leading-6 after:absolute after:-bottom-1 after:left-0 after:h-1 after:w-11 after:bg-primary-200">
            {i18next.t('ElectronicCards:title')}
          </h>
          <Table
            headValues={HEADER}
            files={notifications}
            getFiles={getFiles}
            tableRowClassName="pl-3 grid grid-cols-[164px_96px_200px_200px_518px_72px]"
            className="h-full"
            itemClassName="flex flex-row justify-start items-center pl-3"
            Row={CardRow}
            searchValues={SEARCH_GROUP}
            filters={FILTER_GROUPS}
            pageSize={PAGE_SIZE}
            lastUpdateDate={currentUser?.lastUpdateDate}
            filesLoading={importNotificationsLoading || importedCasesLoading}
            name={i18next.t('ElectronicCards:title')}
          />
        </div>
      </LoadingWrapper>
    </div>
  );
}

export default ElectronicCards;
