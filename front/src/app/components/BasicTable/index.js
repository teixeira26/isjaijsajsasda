import { arrayOf, bool, elementType, func, node, shape, string } from 'prop-types';
import cn from 'classnames';
import { isEven } from '@Zerf-dev/utils';

import LoadingWrapper from '../LoadingWrapper';

import { isEmptyElement } from '#utils/array';

import styles from './style.module.scss';
import Header from './components/Header';
import { headValues as headValuesPropTypes } from './propTypes';
import EmptyContent from './components/EmptyContent';

function BasicTable({
  headValues = [],
  headerClassName,
  Row,
  fields = [],
  containerClassName,
  tableRowClassName,
  itemClassName,
  bodyClassName,
  rowAditionalProps = {},
  isLoading,
  sortColumn,
  getFieldOrder,
  searchValue,
  emptyComponent,
  name
}) {
  const setRowClassName = index => (isEven(index) ? styles.rowEven : styles.rowOdd);

  return (
    <div className={cn(styles.container, containerClassName)}>
      <div className={styles.table}>
        <Header
          headValues={headValues}
          headerClassName={headerClassName}
          tableRowClassName={tableRowClassName}
          sortColumn={sortColumn}
          getFieldOrder={getFieldOrder}
        />
        <LoadingWrapper loading={isLoading} className={styles.loading}>
          {isEmptyElement(fields) && !isLoading ? (
            <EmptyContent emptyComponent={emptyComponent} searchValue={searchValue} name={name} />
          ) : (
            <div className={bodyClassName}>
              {fields.map(({ id, ...values }, index) => (
                <Row
                  key={id}
                  id={id}
                  tableRowClassName={cn(setRowClassName(index), tableRowClassName)}
                  itemClassName={itemClassName || 'flex flex-row justify-start items-center pl-6'}
                  {...values}
                  {...rowAditionalProps}
                />
              ))}
            </div>
          )}
        </LoadingWrapper>
      </div>
    </div>
  );
}

BasicTable.propTypes = {
  bodyClassName: string,
  containerClassName: string,
  emptyComponent: elementType,
  fields: arrayOf(shape({})),
  getFieldOrder: func,
  headerClassName: string,
  headValues: headValuesPropTypes,
  isLoading: bool,
  itemClassName: string,
  name: string,
  Row: node,
  rowAditionalProps: shape({}),
  searchValue: string,
  sortColumn: func,
  tableRowClassName: string
};

export default BasicTable;
