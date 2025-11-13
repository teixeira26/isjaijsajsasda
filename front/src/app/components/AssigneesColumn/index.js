import { arrayOf, bool, func, shape, string } from 'prop-types';
import i18next from 'i18next';

import Assignees from '#components/FileDetails/components/FileInformation/components/Assignees';
import InteractiveTooltip from '#components/InteractiveTooltip';
import AssigneesAmount from '#components/FileDetails/components/FileInformation/components/AssigneesAmount';

import { useAssignees } from './hooks';
import { mapAssigneesProps } from './utils';

function AssigneesColumn({ assignees, isImported, fileId, handleAssign }) {
  const {
    userAssignation,
    userAssignationArray,
    assigneesAmount,
    assigneesTooltip,
    fileError,
    deleteFileError
  } = useAssignees(assignees, isImported, fileId);

  return userAssignation ? (
    <Assignees
      assignees={mapAssigneesProps(assignees)}
      assigneesDisplayed={mapAssigneesProps(userAssignationArray)}
      maxAssignees={1}
      onClick={handleAssign}
      contentClassName="absolute -ml-4"
      labelClassName="left-1/2"
    />
  ) : (
    <InteractiveTooltip
      message={i18next.t('PJNTable:notAssigned')}
      isOpen={fileError}
      onClose={deleteFileError}
      containerClassName="w-60 bottom-8 left-1/2">
      <AssigneesAmount
        amount={assigneesAmount}
        label={assigneesTooltip}
        onClick={assigneesAmount ? handleAssign : null}
      />
    </InteractiveTooltip>
  );
}

AssigneesColumn.propTypes = {
  assignees: arrayOf(
    shape({
      id: string
    })
  ),
  fileId: string,
  handleAssign: func,
  isImported: bool
};

export default AssigneesColumn;
