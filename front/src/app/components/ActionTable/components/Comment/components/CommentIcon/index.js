import { elementType, func } from 'prop-types';

import IconButton from '#components/IconButton';

function CommentIcon({ Icon, onChange }) {
  return (
    <IconButton onClick={onChange}>
      <Icon className="h-6 w-6" />
    </IconButton>
  );
}

CommentIcon.propTypes = {
  Icon: elementType,
  onChange: func
};

export default CommentIcon;
