import { arrayOf, func, string } from 'prop-types';
import cn from 'classnames';
import i18next from 'i18next';

import Comment from '../Comment';
import Mention from '../Comment/components/Mention';

import BasicInput from '#components/BasicInput';
import { assigneesPropType, comment } from '#propTypes/file';
import StyledButton from '#components/StyledButton';

import styles from './styles.module.scss';
import { useComments } from './hooks';

function Comments({ comments = [], containerClassName, actionId, getFiles, assignees }) {
  const {
    values,
    value,
    isMention,
    filterData,
    addMention,
    onKeyDown,
    onChange,
    onClick,
    onRemove,
    onUpdate
  } = useComments({
    comments,
    actionId,
    getFiles,
    assignees
  });
  return (
    <div className={cn('relative flex w-full flex-col px-3 pb-3', containerClassName)}>
      {values.map(({ rawDate, ...rest }, index) => (
        <Comment
          key={rawDate}
          id={rawDate}
          rawDate={rawDate}
          {...rest}
          removeValue={onRemove(index)}
          updateValue={onUpdate(index)}
          assignees={assignees}
        />
      ))}
      <BasicInput
        textArea
        value={value}
        containerClass={styles.commentInput}
        inputClass={styles.input}
        inputContainerClass={styles.inputContainer}
        placeholder={i18next.t('Comments:writeComment')}
        actions={{ onChange, onKeyDown }}>
        {isMention && <Mention data={filterData} addMention={addMention} />}
      </BasicInput>
      <div className="mt-3 flex h-full w-full flex-row items-center justify-between">
        <div className="text-sm text-neutral-500">{i18next.t('Comments:mention')}</div>
        <StyledButton onClick={onClick}>{i18next.t('Comments:comment')}</StyledButton>
      </div>
    </div>
  );
}

Comments.propTypes = {
  actionId: string,
  assignees: assigneesPropType,
  comments: arrayOf(comment),
  containerClassName: string,
  getFiles: func
};

export default Comments;
