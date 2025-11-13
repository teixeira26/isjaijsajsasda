import { func, string } from 'prop-types';

import { ReactComponent as Save } from '#assets/save.svg';
import { ReactComponent as Edit } from '#assets/edit.svg';
import { ReactComponent as Delete } from '#assets/delete.svg';
import { assigneesPropType, comment as commentPropTypes } from '#propTypes/file';

import { useComment } from './hooks';
import CommentContent from './components/CommentContent';
import CommentIcon from './components/CommentIcon';
import Mention from './components/Mention';

function Comment({ content, date, removeValue, updateValue, rawDate, id, assignees, ...props }) {
  const {
    name,
    picture,
    isEditing,
    editedComment,
    setEditedComment,
    saveChanges,
    handleOnClickEdit,
    ref,
    isMention,
    filterData,
    addMention,
    onKeyDown
  } = useComment({ content, updateValue, date, rawDate, id, assignees });

  return (
    <div className="relative my-3 flex w-full flex-row items-center gap-4 self-stretch rounded-lg bg-white p-3">
      <CommentContent
        name={name}
        picture={picture}
        date={date}
        isEditing={isEditing}
        editedComment={editedComment}
        setEditedComment={setEditedComment}
        refVal={ref}
        assignees={assignees}
        onKeyDown={onKeyDown}
        {...props}
      />
      <div className="flex flex-row gap-2">
        {isEditing ? (
          <CommentIcon Icon={Save} onChange={saveChanges} />
        ) : (
          <CommentIcon Icon={Edit} onChange={handleOnClickEdit} />
        )}
        <CommentIcon Icon={Delete} onChange={removeValue} />
      </div>
      {isMention && isEditing && <Mention data={filterData} addMention={addMention} className="top-24" />}
    </div>
  );
}

Comment.propTypes = {
  ...commentPropTypes,
  assignees: assigneesPropType,
  rawDate: string,
  removeValue: func,
  updateValue: func
};

export default Comment;
