import { MAX_ASSIGNEES } from '#components/FileDetails/components/FileInformation/components/Assignees/constants';

export const getLabelPosition = amount => (amount > 3 ? 'left-2/5' : 'left-1/2');
export const getLabelMargin = amount => amount === 3 && '-ml-2';

export const getAssigneesMargin = amount => {
  const margin = ['', 'ml-1', 'ml-1', 'ml-3', 'ml-4'];
  return amount <= MAX_ASSIGNEES ? margin[amount - 1] : margin[MAX_ASSIGNEES];
};
