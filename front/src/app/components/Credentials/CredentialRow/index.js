import { func, string } from 'prop-types';

import Row from '#components/Row';
import { deleteLastItem } from '#utils/array';

import { getCredentialRows } from './utils';

const CredentialRow = ({ id, credential, color, fullName, cuit, portal, handleDelete, ...rowProps }) => {
  const onDelete = () => handleDelete?.({ credentialId: id, cuit });
  const items = getCredentialRows({ credential, color, fullName, cuit, portal, onDelete });
  const rowItems = handleDelete ? items : deleteLastItem(items);
  return <Row id={id} rowItems={rowItems} dataRowId={id} {...rowProps} />;
};

CredentialRow.propTypes = {
  color: string,
  credential: string,
  cuit: string,
  fullName: string,
  handleDelete: func,
  id: string,
  portal: string
};

export default CredentialRow;
