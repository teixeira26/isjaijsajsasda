import Row from '#components/Row';
import { note } from '#propTypes/note';

import { getRowComponents } from './utils';

function NoteTableRow({ date, intervener, detail, ...props }) {
  const rowComponents = getRowComponents({ date, intervener, detail });
  return <Row rowItems={rowComponents} {...props} />;
}

NoteTableRow.propTypes = note;

export default NoteTableRow;
