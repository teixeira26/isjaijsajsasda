import { useMemo } from 'react';
import cn from 'classnames';
import { func } from 'prop-types';

import BasicTable from '#components/BasicTable';
import Pagintation from '#components/Pagination';
import { isEmptyElement } from '#utils/array';
import { getMaxPage } from '#models/table';
import { usePagination } from '#hooks/usePagination';
import styles from '#components/Table/styles.module.scss';
import { useSelectRows } from '#components/Table/hooks';
import { credentialsPropType } from '#propTypes/file';

import { getCredentialHeaders } from './utils';
import CredentialRow from './CredentialRow';
import { useSortValues } from './hooks';
import { PAGE_SIZE } from './constants';
import NoCredentials from './NoCredentials';

function Credentials({ onDelete, credentials }) {
  const { sortedCredentials, sortColumn, getFieldOrder } = useSortValues(credentials);
  const maxPage = useMemo(() => getMaxPage(sortedCredentials.length, PAGE_SIZE), [sortedCredentials]);
  const { data, currentPage, nextPage, prevPage, jump } = usePagination({
    pageSize: PAGE_SIZE,
    maxPage,
    files: sortedCredentials
  });
  const { isSelected, registerRow, selectElement, rows } = useSelectRows({
    page: currentPage
  });

  return (
    <div className={styles.tableContainer}>
      <BasicTable
        files={sortedCredentials}
        Row={CredentialRow}
        emptyComponent={NoCredentials}
        headValues={getCredentialHeaders(onDelete)}
        fields={sortedCredentials}
        tableRowClassName={cn(
          'pl-3 grid grid-cols-[160px_480px_360px_160px]',
          onDelete && 'grid-cols-[160px_480px_360px_160px_48px]'
        )}
        sortColumn={sortColumn}
        getFieldOrder={getFieldOrder}
        headerClassName="pl-3"
        itemClassName="flex flex-row justify-between items-center pl-3"
        rowAditionalProps={{
          rows,
          registerRow,
          isSelected,
          selectElement,
          handleDelete: onDelete
        }}
      />
      {!isEmptyElement(data) && maxPage > 1 && (
        <div className={styles.footer}>
          <Pagintation
            currentPage={currentPage}
            maxPage={maxPage}
            nextPage={nextPage}
            prevPage={prevPage}
            jump={jump}
          />
        </div>
      )}
    </div>
  );
}

Credentials.defaultProps = {
  onDelete: null
};

Credentials.propTypes = {
  credentials: credentialsPropType,
  onDelete: func
};

export default Credentials;
