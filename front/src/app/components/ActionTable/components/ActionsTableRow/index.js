import { arrayOf, func, string } from 'prop-types';
import { useParams } from 'react-router';

import Comments from '../Comments';

import Row from '#components/Row';
import { useToggle } from '#hooks/useToggle';
import { comment } from '#propTypes/file';

import { actionsTableRow } from './utils';

function ActionsTableRow({
  description,
  type,
  presentationDate,
  loadDate,
  comments,
  pdfUrl,
  extraDocumentUrl,
  selectedRow,
  id,
  getFiles,
  ...rowProps
}) {
  const [isOpen, setIsOpen] = useToggle();
  const { id: fileId } = useParams();
  const rowItems = actionsTableRow({
    description,
    type,
    presentationDate,
    loadDate,
    pdfUrl,
    extraDocumentUrl,
    comments,
    fileId,
    onClickComment: () => setIsOpen()
  });

  return (
    <>
      <Row rowItems={rowItems} id={id} selectedRow={selectedRow} {...rowProps} />
      {isOpen && <Comments comments={comments} actionId={id} getFiles={getFiles} {...rowProps} />}
    </>
  );
}

ActionsTableRow.propTypes = {
  comments: arrayOf(comment),
  description: string,
  extraDocumentUrl: string,
  getFiles: func,
  id: string,
  itemClassName: string,
  loadDate: string,
  pdfUrl: string,
  presentationDate: string,
  selectedRow: string,
  tableRowClassName: string,
  type: string
};

export default ActionsTableRow;
