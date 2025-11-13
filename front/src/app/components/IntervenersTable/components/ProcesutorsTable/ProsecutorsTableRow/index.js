import cn from 'classnames';
import { string } from 'prop-types';

import styles from '../../styles.module.scss';

import Row from '#components/Row';
import { interveningProsecutor } from '#propTypes/file';

import { prosecutorsTableRow } from './utils';

function ProsecutorsTableRow({ prosecution, prosecutor, tableRowClassName, ...rowProps }) {
  const rowItems = prosecutorsTableRow({ prosecution, prosecutor });
  return (
    <Row rowItems={rowItems} tableRowClassName={cn(tableRowClassName, styles.tableRowField)} {...rowProps} />
  );
}

ProsecutorsTableRow.propTypes = {
  ...interveningProsecutor,
  tableRowClassName: string
};

export default ProsecutorsTableRow;
