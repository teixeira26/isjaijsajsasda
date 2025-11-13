import { useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { useArray } from '#hooks/useArray';
import { removeElementByIndex, updateElementByIndex } from '#utils/array';
import { buildDateAndHour } from '#utils/date';
import legalCasesActions from '#redux/LegalCases/actions';
import { getName } from '#components/Assignee/utils';
import { useMount } from '#hooks/useMount';
import { KEYS } from '#constants/keyboard';
import { WHITESPACE_REGEX } from '#constants/regex';

import { mapCommentValues } from './mappers';

export const useMention = ({ assignees, value, onAddMention }) => {
  const { values: mentions, push: addToMentions, resetArray } = useArray([]);

  useMount(() => {
    resetArray();
  });

  const { inputs, lastInput, isMention } = useMemo(() => {
    const comment = value.split(WHITESPACE_REGEX);
    const lastComment = comment[comment.length - 1];
    return { inputs: comment, lastInput: lastComment, isMention: lastComment.startsWith('@') };
  }, [value]);

  const filterData = useMemo(
    () =>
      assignees?.reduce((acc, { name, surname, fullName, ...props }) => {
        const display = getName(fullName, name, surname);
        if (display?.toLowerCase()?.includes(lastInput.replace('@', '').toLowerCase())) {
          return [...acc, { ...props, name, surname, fullName, display }];
        }
        return acc;
      }, []),
    [lastInput, assignees]
  );

  const addMention = (id, display) => {
    const mention = `@${display}`;
    addToMentions({ id, mention });
    inputs[inputs.length - 1] = mention;
    onAddMention?.(`${inputs.join(' ')} `);
  };

  const onKeyDown = e => {
    if (e.key === KEYS.ENTER && isMention) {
      e.preventDefault();
      if (filterData?.length) {
        const { id, display } = filterData?.[0];
        addMention(id, display);
      }
    }
  };

  const getAllMentions = () =>
    mentions.reduce((acc, { mention, id }) => {
      if (value.includes(mention) && !acc.includes(id)) {
        return [...acc, id];
      }
      return acc;
    }, []);

  return {
    isMention,
    filterData,
    mentions,
    addMention,
    onKeyDown,
    getAllMentions
  };
};

export const useComments = ({ comments = [], actionId, getFiles, assignees }) => {
  const dispatch = useDispatch();
  const { values, push, removeByIndex, updateByIndex } = useArray(comments);
  const [value, setValue] = useState('');
  const currentUser = useSelector(state => state.auth.currentUser);

  const updateActionComments = newValues => {
    dispatch(
      legalCasesActions.updateLegalAction({
        id: actionId,
        comments: newValues.map(mapCommentValues(currentUser)),
        getFiles
      })
    );
  };

  const handleOnRemove = index => () => {
    updateActionComments(removeElementByIndex(values, index));
    removeByIndex(index);
  };

  const handleOnUpdate = index => updatedValue => {
    updateActionComments(updateElementByIndex(values, index, updatedValue));
    updateByIndex(index)(updatedValue);
  };

  const { isMention, filterData, addMention, onKeyDown, getAllMentions } = useMention({
    assignees,
    value,
    onAddMention: inputs => setValue(inputs)
  });

  const handleOnChange = e => setValue(e.target.value);

  const handleOnClick = () => {
    const tags = getAllMentions();
    if (value) {
      const date = new Date();
      const newValue = {
        content: value,
        rawDate: date,
        date: buildDateAndHour(date),
        user: { id: currentUser?.id },
        mentions: tags || []
      };
      updateActionComments([...values, newValue]);
      push({ ...newValue, mentions: [] });
      setValue('');
    }
  };

  return {
    onClick: handleOnClick,
    onRemove: handleOnRemove,
    onChange: handleOnChange,
    onUpdate: handleOnUpdate,
    setValue,
    isMention,
    filterData,
    addMention,
    onKeyDown,
    values,
    value
  };
};
