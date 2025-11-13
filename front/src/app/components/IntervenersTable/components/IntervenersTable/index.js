import { arrayOf, func, number, oneOfType, shape, string } from 'prop-types';
import { useEffect } from 'react';

import BasicTable from '#components/BasicTable';
import Pagintation from '#components/Pagination';
import { getMaxPage } from '#models/table';
import { buildSearchQuery } from '#models/query';
import { usePagination } from '#hooks/usePagination';
import { interveningPart, interveningExpert, interveningProsecutor } from '#propTypes/file';
import { isEmptyElement } from '#utils/array';
import EmptyResult from '#components/BasicTable/components/EmptyResult';

import styles from './styles.module.scss';

function IntervenersTable({
  pageSize,
  files = [],
  getFiles = () => null,
  searchGroup = [],
  searchValue,
  name,
  ...tableProps
}) {
  const maxPage = getMaxPage(files.length, pageSize);
  const { data, currentPage, nextPage, prevPage, jump } = usePagination({ pageSize, maxPage, files });

  useEffect(() => {
    getFiles({
      searchQuery: buildSearchQuery(searchGroup, searchValue)
    });
  }, [searchValue, currentPage]);

  return (
    <>
      <BasicTable
        fields={data}
        {...tableProps}
        searchValue={searchValue}
        name={name}
        emptyComponent={EmptyResult}
      />
      {!isEmptyElement(data) && (
        <div className={styles.paginationContainer}>
          <Pagintation
            currentPage={currentPage}
            jump={jump}
            prevPage={prevPage}
            nextPage={nextPage}
            maxPage={maxPage}
          />
        </div>
      )}
    </>
  );
}

IntervenersTable.propTypes = {
  files: arrayOf(oneOfType([interveningPart, interveningExpert, interveningProsecutor])),
  getFiles: func,
  name: string,
  pageSize: number,
  searchGroup: arrayOf(shape({ field: string })),
  searchValue: string
};

export default IntervenersTable;
