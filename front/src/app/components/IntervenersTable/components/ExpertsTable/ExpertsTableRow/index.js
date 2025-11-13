import { string } from 'prop-types';

import TableRow from '../../Table/TableRow';

import { interveningExpert } from '#propTypes/file';
import { LIST_FIELD_TYPE } from '#constants/legalCases';

function ExpertsTableRow({ id, profession, name, email, contact, tableRowClassName, ...rowProps }) {
  return (
    <TableRow
      id={id}
      type={profession}
      name={name}
      email={email}
      contact={contact}
      tableRowClassName={[tableRowClassName]}
      listFieldType={LIST_FIELD_TYPE.EXPERTS}
      {...rowProps}
    />
  );
}

ExpertsTableRow.propTypes = {
  ...interveningExpert,
  itemClassName: string,
  tableRowClassName: string
};

export default ExpertsTableRow;
