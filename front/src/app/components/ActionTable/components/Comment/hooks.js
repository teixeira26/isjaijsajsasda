import { useState, useRef } from 'react';
import { useSelector } from 'react-redux';

import { useMention } from '../Comments/hooks';

import { usePersonalInformation } from '#components/SideBar/components/Profile/hooks';

export const useComment = ({ content, updateValue, date, rawDate, id, assignees }) => {
  const { name, picture } = usePersonalInformation();
  const [isEditing, setIsEditing] = useState(false);
  const [editedComment, setEditedComment] = useState(content);
  const currentUser = useSelector(state => state.auth.currentUser);
  const ref = useRef();

  const handleSetIsEditing = () => setIsEditing(prevValue => !prevValue);

  const { isMention, filterData, addMention, onKeyDown, getAllMentions } = useMention({
    assignees,
    value: editedComment,
    onAddMention: inputs => setEditedComment(inputs)
  });

  const saveChanges = () => {
    const tags = getAllMentions();
    handleSetIsEditing();
    const updatedValue = {
      id,
      content: editedComment,
      rawDate,
      date,
      user: { id: currentUser?.id },
      mentions: tags || []
    };
    updateValue(updatedValue);
  };

  const handleOnClickEdit = () => {
    handleSetIsEditing();
    if (!isEditing) {
      ref.current.setSelectionRange(editedComment.length, editedComment.length);
      ref.current.focus();
    }
  };

  return {
    name,
    picture,
    isEditing,
    handleSetIsEditing,
    saveChanges,
    handleOnClickEdit,
    editedComment,
    setEditedComment,
    ref,
    isMention,
    filterData,
    addMention,
    onKeyDown
  };
};
