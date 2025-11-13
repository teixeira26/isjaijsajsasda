/* eslint-disable max-lines */
/* eslint-disable complexity */
import { useEffect, useMemo } from 'react';
import { arrayOf, node, number, shape, string, bool, func, elementType } from 'prop-types';
import cn from 'classnames';
import { useDispatch } from 'react-redux';
import { useUpdateEffect } from 'react-use';

import { headValues as headValuesPropTypes } from '../BasicTable/propTypes';
import FilterBadges from '../FilterButton/components/FilterBadges';

import BasicTable from '#components/BasicTable';
import { usePagination } from '#hooks/usePagination';
import Pagination from '#components/Pagination';
import { getMaxPage } from '#models/table';
import { CENTER_SCROLL_INTO_VIEW } from '#constants/scroll';
import { isEmptyElement } from '#utils/array';
import AuthActions from '#redux/Auth/actions';
import useDebounce from '#hooks/useDebounce';
import EmptyResult from '#components/BasicTable/components/EmptyResult';
import { optionsMapper } from '#components/FilterButton/utils';

import LastUpdate from './components/LastUpdate';
import styles from './styles.module.scss';
import { useSearchAndFilter, useSelectRows, useSortValues } from './hooks';
import FilterOptions from './components/FilterOptions';
import SelectRowsOptions from './components/SelectRowsOptions';
import { DEBOUNCE_TIME } from './constants';
import ImportedCases from './components/ImportedCases';

const Table = ({
  className,
  headValues,
  Row,
  files,
  filesLoading,
  pageSize,
  filters,
  tableRowClassName,
  setFileToImport,
  openDeleteFileModal,
  cancelFileImport,
  getFiles,
  searchValues,
  basicTableContainer,
  withRowSelection,
  tableContainerClassName,
  tableBodyClassName,
  rowAditionalProps,
  headerClassName,
  selectedRow = null,
  currentFavouriteCases,
  setCurrentFavouriteCases,
  extraButtons: ExtraButtons,
  scrollToSelected,
  getDataRowId,
  hasImportedCases,
  setIsImportingCases,
  lastUpdateDate,
  tableHeaderClassName,
  filterClassName,
  FilterComponent,
  withFilterLabels,
  filterContainerClassName,
  importedLegalCases,
  emptyComponent,
  initialOrder,
  totalFiles,
  manualPagination,
  ...props
}) => {
  const dispatch = useDispatch();
  const maxPage = useMemo(() => getMaxPage(manualPagination ? totalFiles : files.length, pageSize), [files]);
  const { data, currentPage, nextPage, prevPage, jump } = usePagination({
    pageSize,
    maxPage,
    files,
    selectedRow
  });

  const { columnOrdering, sortColumn, getFieldOrder } = useSortValues(headValues, initialOrder);
  const {
    areAllSelected,
    unselectAll,
    selectAll,
    areSomeSelected,
    isSelected,
    registerRow,
    selectElement,
    rows,
    setFavourite,
    areAllFavourites
  } = useSelectRows({ page: currentPage, currentFavouriteCases, setCurrentFavouriteCases });

  const {
    values,
    searchValue,
    mappedOptions,
    addValue,
    getValue,
    isChecked,
    removeValue,
    onSelect,
    setSearchValue,
    handleGetFiles,
    onFilterChange
  } = useSearchAndFilter({
    getFiles,
    filters,
    searchValues,
    columnOrdering,
    page: manualPagination ? currentPage : null
  });

  const EmptyComponent = useMemo(
    () =>
      isEmptyElement(files) && !searchValue && isEmptyElement(optionsMapper(values))
        ? emptyComponent || EmptyResult
        : EmptyResult,
    [files, searchValue, values]
  );

  const debouncedSearchValue = useDebounce(searchValue, DEBOUNCE_TIME);

  useUpdateEffect(() => {
    if (manualPagination) {
      jump(1);
    }
  }, [totalFiles]);

  useUpdateEffect(() => {
    if (manualPagination) {
      handleGetFiles();
    }
  }, [currentPage]);

  useEffect(() => {
    handleGetFiles();
  }, [columnOrdering, debouncedSearchValue]);

  useEffect(() => {
    if (hasImportedCases) {
      handleGetFiles(() => {
        dispatch(AuthActions.getCredentials());
        setIsImportingCases(false);
      });
    }
  }, [hasImportedCases]);

  useEffect(() => {
    const file = scrollToSelected && data.find(element => element.id === selectedRow);
    if (file) {
      document.querySelector(`[data-row-id="${getDataRowId(file)}"]`).scrollIntoView(CENTER_SCROLL_INTO_VIEW);
    }
  }, [selectedRow, data]);

  const importFile = id => setFileToImport({ id, getFiles: handleGetFiles });
  const cancelImport = id => cancelFileImport({ id });

  return (
    <div className={cn(styles.table, className)}>
      <div className={cn(filterClassName || styles.header, tableHeaderClassName)}>
        <FilterOptions
          searchValue={searchValue}
          searchBarPlaceholder={searchValues?.placeholder}
          setSearchValue={setSearchValue}
          filterFiles={handleGetFiles}
          filters={filters}
          values={values}
          addValue={addValue}
          removeValue={removeValue}
          isChecked={isChecked}
          getValue={getValue}
          onSelect={onSelect}
          FilterComponent={FilterComponent}
          innerContainerClassName={filterContainerClassName}>
          <ExtraButtons />
        </FilterOptions>
      </div>
      {withFilterLabels && !isEmptyElement(mappedOptions) && (
        <FilterBadges options={mappedOptions} removeValue={onFilterChange} />
      )}
      {withRowSelection && (
        <SelectRowsOptions
          areAllSelected={areAllSelected}
          areSomeSelected={areSomeSelected}
          unselectAll={unselectAll}
          selectAll={selectAll}
          setFavourite={setFavourite}
          areAllFavourites={areAllFavourites}
        />
      )}
      <div className={cn(styles.tableContainer, tableContainerClassName)}>
        <div className="flex w-full flex-row justify-between">
          <div>{lastUpdateDate && <LastUpdate lastUpdateDate={lastUpdateDate} />}</div>
          {!isNaN(importedLegalCases) && <ImportedCases importedCases={importedLegalCases} />}
        </div>
        <BasicTable
          Row={Row}
          headValues={headValues}
          fields={manualPagination ? files : data}
          tableRowClassName={tableRowClassName}
          containerClassName={basicTableContainer}
          rowAditionalProps={{
            rows,
            registerRow,
            isSelected,
            selectElement,
            importFile,
            openDeleteFileModal,
            cancelImport,
            getFiles: handleGetFiles,
            selectedRow,
            currentFavouriteCases,
            setCurrentFavouriteCases,
            ...rowAditionalProps
          }}
          isLoading={filesLoading}
          sortColumn={sortColumn}
          getFieldOrder={getFieldOrder}
          bodyClassName={tableBodyClassName}
          headerClassName={headerClassName}
          searchValue={searchValue}
          emptyComponent={EmptyComponent}
          {...props}
        />
        {!isEmptyElement(totalFiles ? files : data) && maxPage > 1 && (
          <div className={styles.footer}>
            <Pagination
              currentPage={currentPage}
              maxPage={maxPage}
              nextPage={nextPage}
              prevPage={prevPage}
              jump={jump}
            />
          </div>
        )}
      </div>
    </div>
  );
};

Table.propTypes = {
  basicTableContainer: string,
  cancelFileImport: func,
  className: string,
  currentFavouriteCases: arrayOf(string),
  emptyComponent: elementType,
  extraButtons: node,
  files: arrayOf(shape({})),
  filesLoading: bool,
  filterClassName: string,
  FilterComponent: node,
  filterContainerClassName: string,
  filters: arrayOf(shape({})),
  getDataRowId: func,
  getFiles: func,
  hasImportedCases: bool,
  headerClassName: string,
  headValues: headValuesPropTypes,
  importedLegalCases: number,
  initialOrder: shape({}),
  lastUpdateDate: string,
  manualPagination: bool,
  openDeleteFileModal: func,
  pageSize: number,
  Row: node,
  rowAditionalProps: shape({}),
  scrollToSelected: bool,
  searchValues: shape({
    placeholder: string,
    values: arrayOf(
      shape({
        field: string,
        type: string
      })
    )
  }),
  selectedRow: string,
  setCurrentFavouriteCases: func,
  setFileToImport: func,
  setIsImportingCases: func,
  tableBodyClassName: string,
  tableContainerClassName: string,
  tableHeaderClassName: string,
  tableRowClassName: string,
  totalFiles: number,
  withFilterLabels: bool,
  withRowSelection: bool
};

Table.defaultProps = {
  extraButtons: () => null,
  files: [],
  filters: [],
  getDataRowId: value => value.id,
  getFiles: () => null,
  hasImportedCases: false,
  manualPagination: false,
  openDeleteFileModal: () => null,
  pageSize: 0,
  rowAditionalProps: {},
  scrollToSelected: false,
  setFileToImport: () => null,
  setIsImportingCases: () => null,
  totalFiles: null,
  withFilterLabels: false,
  withRowSelection: false
};

export default Table;
