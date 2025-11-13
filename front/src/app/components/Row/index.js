import { arrayOf, bool, shape, string } from 'prop-types';
import cn from 'classnames';

import styles from './styles.module.scss';

function Row({ id: rowId, dataRowId, isEditing, rowItems, tableRowClassName, itemClassName, selectedRow }) {
  return (
    <div
      data-row-id={dataRowId}
      className={cn(tableRowClassName, {
        [styles.selected]: rowId === selectedRow,
        '!max-h-24 !min-h-20': isEditing
      })}>
      {rowItems.map(({ id, Component = 'p', child, itemContainer, hide, onClickContainer, ...props }) => (
        <div
          key={id}
          className={cn(itemClassName, itemContainer, {
            [styles.clickable]: !!onClickContainer
          })}
          onClick={() => onClickContainer?.()}>
          {!hide && <Component {...props}>{child}</Component>}
        </div>
      ))}
    </div>
  );
}

Row.propTypes = {
  dataRowId: string,
  id: string,
  isEditing: bool,
  itemClassName: string,
  rowItems: arrayOf(shape({})),
  selectedRow: string,
  tableRowClassName: string
};

Row.defaultProps = {
  dataRowId: null,
  isEditing: false,
  selectedRow: null
};

export default Row;
