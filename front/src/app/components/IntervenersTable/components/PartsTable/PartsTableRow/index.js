import { string } from 'prop-types';

import TableRow from '../../Table/TableRow';

import { interveningPart } from '#propTypes/file';
import { LIST_FIELD_TYPE } from '#constants/legalCases';

import styles from './styles.module.scss';

function PartsTableRow({ id, type, name, email, contact, tableRowClassName, parentRow, ...rowProps }) {
  const styleOfRow = parentRow ? styles.childRow : styles.parentRow;
  return (
    <TableRow
      id={id}
      type={type}
      name={name}
      email={email}
      contact={contact}
      tableRowClassName={[tableRowClassName, styleOfRow]}
      parentRow={parentRow}
      listFieldType={LIST_FIELD_TYPE.PARTICIPANTS}
      {...rowProps}
    />
  );
}

PartsTableRow.propTypes = {
  ...interveningPart,
  itemClassName: string,
  parentRow: string,
  tableRowClassName: string
};

export default PartsTableRow;
