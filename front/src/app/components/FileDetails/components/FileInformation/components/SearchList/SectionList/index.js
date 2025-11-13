import { arrayOf, shape, string } from 'prop-types';
import { useState } from 'react';

import SectionTitle from '../SectionTitle';

import { ReactComponent as Delete } from '#assets/cross.svg';
import { isEmptyElement } from '#utils/array';
import Assignee from '#components/Assignee';
import { getProps } from '#components/Assignee/utils';

import { DEFAULT_STATE } from './constants';

function SectionList({ sections, ...props }) {
  const [selected, setSelected] = useState(DEFAULT_STATE);
  const handleSelect = (id, listId, onSelect, assigneeData) => () => {
    if (selected.id === id) {
      return setSelected(DEFAULT_STATE);
    }
    setSelected({ listId, id });
    return onSelect?.(id, assigneeData);
  };

  const isSelected = (id, listId) => selected.id === id && selected.listId === listId;

  return sections?.map(
    ({ id: listId, title, section, addAssignee, deleteAssignee, emptyState, SectionComponent = null }) => (
      <div key={listId} className="flex w-full flex-col">
        <SectionTitle title={title} className="bg-neutral-50 text-neutral-700" />
        {isEmptyElement(section) && <SectionTitle title={emptyState} className="text-neutral-500" />}
        {section?.map(({ id, name, surname = '', picture = '', ...sectionProps }) => {
          const { bottom } = getProps(picture);
          return (
            <Assignee
              key={id}
              name={name}
              surname={surname}
              picture={picture}
              onClick={handleSelect(id, listId, addAssignee, { name, surname, picture })}
              className={isSelected(id, listId) ? 'bg-secondary-100' : 'bg-white'}
              SectionComponent={SectionComponent}
              {...props}
              {...sectionProps}>
              {isSelected(id, listId) && deleteAssignee && (
                <Delete
                  onClick={() => deleteAssignee(id)}
                  className={`absolute ${bottom} right-0 flex h-3 w-3 flex-col items-center justify-center rounded-full bg-danger-300 p-0.5`}
                />
              )}
            </Assignee>
          );
        })}
      </div>
    )
  );
}

SectionList.propTypes = {
  sections: arrayOf(shape({ name: string }))
};

export default SectionList;
