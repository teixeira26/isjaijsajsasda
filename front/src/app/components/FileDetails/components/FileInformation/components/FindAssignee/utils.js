import i18next from 'i18next';

import { deleteLastItem } from '#utils/array';

const getTableSections = (assignees, notAssignees, handleDeleteAssignee, handleAddAssignee) => [
  {
    id: 'assignees',
    section: assignees,
    title: i18next.t('FileDetails:asignees'),
    deleteAssignee: id => handleDeleteAssignee(id),
    emptyState: i18next.t('FileDetails:emptyAssignees')
  },
  {
    id: 'notAssignees',
    section: notAssignees,
    title: i18next.t('FileDetails:assign'),
    addAssignee: (id, data) => handleAddAssignee(id, data),
    emptyState: i18next.t('FileDetails:emptyNotAssignees')
  }
];

export const getSections = ({
  assignees,
  notAssignees,
  deleteAssignee,
  addAssignee,
  onlyAssigneesSection
}) => {
  const sections = getTableSections(assignees, notAssignees, deleteAssignee, addAssignee);
  return onlyAssigneesSection ? deleteLastItem(sections) : sections;
};
