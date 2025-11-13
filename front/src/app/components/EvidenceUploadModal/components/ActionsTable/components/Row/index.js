import { bool, func, string } from 'prop-types';
import { useParams } from 'react-router-dom';

import Row from '#components/Row';

import { actionsTableRow } from './utils';

function ActionsTableRow({
  description,
  presentationDate,
  loadDate,
  pdfUrl,
  extraDocumentUrl,
  setFile,
  isSelected,
  isDigitalDocument,
  ...rowProps
}) {
  const fileUrl = pdfUrl || extraDocumentUrl;
  const { id: fileId } = useParams();

  const rowItems = actionsTableRow({
    description,
    presentationDate,
    loadDate,
    pdfUrl,
    extraDocumentUrl,
    isDigitalDocument,
    rowIsSelected: isSelected(fileUrl),
    onClickCheckbox: () => setFile(fileUrl),
    fileId
  });

  return <Row rowItems={rowItems} {...rowProps} />;
}

ActionsTableRow.propTypes = {
  description: string,
  extraDocumentUrl: string,
  id: string,
  isDigitalDocument: bool,
  isSelected: func,
  loadDate: string,
  pdfUrl: string,
  presentationDate: string,
  setFile: func
};

export default ActionsTableRow;
