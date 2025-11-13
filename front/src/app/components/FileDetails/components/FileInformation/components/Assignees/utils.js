import { isEmptyElement } from '#utils/array';

import { ASSIGNES_CONTAINER_STYLES, MAX_ASSIGNEES } from './constants';

export const getAssigneesProps = assignees => {
  const { width = 'w-24', margin = '' } =
    !isEmptyElement(assignees) &&
    assignees.length <= MAX_ASSIGNEES &&
    ASSIGNES_CONTAINER_STYLES[assignees.length - 1];

  return {
    width,
    margin
  };
};
