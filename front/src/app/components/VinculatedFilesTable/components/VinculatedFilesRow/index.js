import { string, func, bool } from 'prop-types';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { push } from 'connected-react-router';

import Row from '#components/Row';
import { associated } from '#propTypes/file';
import { ROUTES } from '#constants/routes';

import { associatedItems } from './utils';

function VinculatedFilesRow({
  id,
  dependence,
  cover,
  status,
  lastAction,
  number,
  isImported,
  notesImported,
  actionsImported,
  importState,
  importFile,
  cancelImport,
  lastActionPdfUrl,
  ...rowProps
}) {
  const dispatch = useDispatch();
  const [error, setError] = useState(false);
  const isCompletelyImported = isImported && notesImported && actionsImported;

  const getFileDetail = () => {
    if (isCompletelyImported) {
      dispatch(push(ROUTES.FILE_DETAILS.path.replace(':id', id)));
    }
    setError(!isCompletelyImported);
  };

  const rowItems = associatedItems({
    dependence,
    cover,
    status,
    lastAction,
    file: number,
    isImported: isCompletelyImported,
    importFile: () => importFile(id),
    cancelImport: () => cancelImport(id),
    importState,
    onClickContainer: getFileDetail,
    error,
    setError,
    lastActionPdfUrl
  });

  return <Row rowItems={rowItems} {...rowProps} />;
}

VinculatedFilesRow.propTypes = {
  ...associated,
  actionsImported: bool,
  cancelImport: func,
  importFile: func,
  importState: string,
  itemClassName: string,
  notesImported: bool,
  tableRowClassName: string
};

export default VinculatedFilesRow;
