import cn from 'classnames';
import { arrayOf, bool, func, instanceOf, shape, string } from 'prop-types';
import TextareaAutosize from 'react-textarea-autosize';
import parse from 'html-react-parser';

import { MAX_COMMENT_LENGTH } from './constants';
import { getMentions } from './utils';

function CommentContent({
  picture,
  date,
  name,
  isEditing,
  editedComment,
  setEditedComment,
  refVal,
  assignees,
  onKeyDown
}) {
  const handleChangeText = e => setEditedComment(e.target.value);
  const getRef = tag => (refVal.current = tag);

  return (
    <div className="flex w-full flex-col">
      <div className="flex flex-row items-center gap-2">
        <img src={picture} className="h-8 w-8 rounded-full" />
        <div className="flex flex-row items-center">
          <p className="mr-1 font-barlow text-base font-bold text-primary-300">{name}</p>
          <p className="mt-1 font-nunito text-xs font-normal text-neutral-500">{` - ${date}`}</p>
        </div>
      </div>
      <div className="flex w-full flex-col">
        {isEditing ? (
          <TextareaAutosize
            className={cn(
              'mt-1 w-full resize-none overflow-hidden border border-solid border-transparent p-4 leading-6',
              {
                'rounded-lg !border-neutral-500': isEditing
              }
            )}
            name="comment"
            maxRows={20}
            defaultValue={editedComment}
            onChange={handleChangeText}
            readOnly={!isEditing}
            maxLength={MAX_COMMENT_LENGTH}
            ref={getRef}
            onKeyDown={onKeyDown}
            value={editedComment}
          />
        ) : (
          <span className="inline w-full overflow-auto break-keep p-4 text-neutral-700 [&>*]:inline [&>*]:font-bold [&>*]:text-primary-300">
            {parse(getMentions(assignees, editedComment))}
          </span>
        )}
      </div>
    </div>
  );
}

CommentContent.propTypes = {
  assignees: arrayOf(shape({})),
  date: string,
  editedComment: string,
  isEditing: bool,
  name: string,
  picture: string,
  refVal: shape({ current: instanceOf(Element) }),
  setEditedComment: func,
  onKeyDown: func
};

export default CommentContent;
