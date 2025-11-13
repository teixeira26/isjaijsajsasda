import { bool, func, string } from 'prop-types';
import i18next from 'i18next';

import { useFileInformation } from '../../hooks';
import AssigneesAmount from '../AssigneesAmount';
import Assignees from '../Assignees';
import { MAX_ASSIGNEES } from '../Assignees/constants';

import StatusBadge from '#components/StatusBadge';
import { isEmptyElement } from '#utils/array';
import { assigneesPropType, credentialsPropType } from '#propTypes/file';

function FileAssignees({ assignees, handleAssign, credentials, emptyClassName, hasPermission, ...props }) {
  const { fileAssignees, assigneesDisplayed } = useFileInformation(assignees, credentials);

  return isEmptyElement(fileAssignees) ? (
    hasPermission ? (
      <AssigneesAmount
        amount="0"
        containerClassName={emptyClassName}
        label={i18next.t('FileDetails:noAssign')}
        onClick={handleAssign}
      />
    ) : (
      <StatusBadge
        className="mr-6 !h-auto !w-auto !max-w-max px-2 py-1"
        value={i18next.t('FileDetails:notAssigned')}
      />
    )
  ) : (
    <Assignees
      assignees={fileAssignees}
      assigneesDisplayed={assigneesDisplayed}
      maxAssignees={MAX_ASSIGNEES}
      onClick={handleAssign}
      {...props}
    />
  );
}

FileAssignees.propTypes = {
  assignees: assigneesPropType,
  credentials: credentialsPropType,
  emptyClassName: string,
  handleAssign: func,
  hasPermission: bool
};

export default FileAssignees;
