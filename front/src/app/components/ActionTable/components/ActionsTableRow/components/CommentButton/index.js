import { arrayOf, func, shape } from 'prop-types';
import i18next from 'i18next';

import { ReactComponent as Comment } from '#assets/comment.svg';
import IconButton from '#components/IconButton';
import { isEmptyElement } from '#utils/array';

function CommentButton({ onClick, comments }) {
  return (
    <IconButton onClick={onClick} label={i18next.t('Buttons:comment')} buttonClassName="cursor-pointer">
      <Comment />
      {!isEmptyElement(comments) && (
        <span className="absolute right-0 top-0 z-10 flex h-4 w-4 flex-shrink-0 flex-col justify-center rounded-full bg-primary-400 text-center font-barlow text-xs font-bold text-white">
          {Math.min(comments.length, 99)}
        </span>
      )}
    </IconButton>
  );
}

CommentButton.propTypes = {
  comments: arrayOf(shape({})),
  onClick: func
};

export default CommentButton;
