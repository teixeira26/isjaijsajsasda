import { string } from 'prop-types';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useParams } from 'react-router';
import cn from 'classnames';

import { useToggle } from '#hooks/useToggle';
import { interveningPart } from '#propTypes/file';
import CasesActions from '#redux/LegalCases/actions';
import Row from '#components/Row';

import { getTableItems, onChangeContact, onChangeEmail } from './utils';

function TableRow({
  id,
  type,
  name,
  email,
  contact,
  tableRowClassNames,
  headerId,
  listFieldType,
  ...rowProps
}) {
  const { id: legalCaseId } = useParams();
  const dispatch = useDispatch();
  const [isEditing, setIsEditing] = useToggle(false);
  const [emailValue, setEmailValue] = useState(email);
  const [contactValue, setContactValue] = useState(contact);
  const [emailError, setEmailError] = useState(false);
  const [contactError, setContactError] = useState(false);

  const onEdit = () => {
    if (!emailError && !contactError) {
      dispatch(
        // TODO: Change emails and contacts field to receive multiple values
        // For now, emails and contacts only receive one value, everything is handled in back
        CasesActions.updateLegalCaseListField({
          id,
          legalCaseId,
          listFieldType,
          contacts: contactValue,
          emails: emailValue
        })
      );
      setIsEditing();
    }
  };

  const onEditFunction = isEditing ? onEdit : setIsEditing;

  const rowItems = getTableItems({
    type,
    name,
    email,
    contact,
    contactValue,
    emailValue,
    isEditing,
    onChangeContactValue: value => onChangeContact(value, setContactValue, setContactError),
    onChangeEmailValue: value => onChangeEmail(value, setEmailValue, setEmailError),
    onEdit: onEditFunction,
    emailError,
    contactError,
    headerId
  });
  return (
    <Row isEditing={isEditing} rowItems={rowItems} tableRowClassName={cn(tableRowClassNames)} {...rowProps} />
  );
}

TableRow.propTypes = {
  ...interveningPart,
  itemClassName: string,
  listFieldType: string,
  parentRow: string,
  tableRowClassName: string
};

export default TableRow;
