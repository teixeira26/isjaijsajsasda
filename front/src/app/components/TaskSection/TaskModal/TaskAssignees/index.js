import { string } from 'prop-types';

import { useTaskAssignees } from '../hooks';

import AssigneesSection from '#components/FileDetails/components/FileInformation/components/AssigneesSection';

function TaskAssignees({ mode, ...formProps }) {
  const { values, sections, disabled } = useTaskAssignees({ mode, ...formProps });
  return (
    <AssigneesSection
      disabled={disabled}
      assignees={values}
      customSections={sections}
      containerClassName="-left-12 top-8"
      assigneePermission
    />
  );
}

TaskAssignees.propTypes = {
  mode: string
};

export default TaskAssignees;
