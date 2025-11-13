import { arrayOf, func, string } from 'prop-types';
import i18next from 'i18next';
import cn from 'classnames';
import { useRef, useEffect } from 'react';

import { assigneesPropType } from '#propTypes/file';
import { isEmptyElement } from '#utils/array';
import Assignee from '#components/Assignee';
import { useClickedOutside } from '#hooks/useClickedOutside';
import { useToggle } from '#hooks/useToggle';

function Mention({ data, addMention, className }) {
  const ref = useRef(null);
  const didClickOutside = useClickedOutside(ref);
  const [showAssignees, setShowAssignees] = useToggle(true);
  useEffect(() => {
    if (showAssignees && didClickOutside) {
      setShowAssignees();
    }
  }, [didClickOutside, showAssignees]);
  return (
    showAssignees && (
      <div
        ref={ref}
        className={cn(
          'absolute left-3 top-14 z-50 flex h-auto max-h-48 w-96 flex-col overflow-auto rounded-lg border border-neutral-300 bg-white',
          className
        )}>
        {isEmptyElement(data) ? (
          <div className="p-2">{i18next.t('Comments:emptyAssignees')}</div>
        ) : (
          data.map(({ id, display, ...props }) => (
            <div key={id} onClick={() => addMention(id, display)} className="hover:bg-hover">
              <Assignee {...props} />
            </div>
          ))
        )}
      </div>
    )
  );
}

Mention.propTypes = {
  addMention: func,
  className: string,
  data: arrayOf(assigneesPropType)
};

export default Mention;
