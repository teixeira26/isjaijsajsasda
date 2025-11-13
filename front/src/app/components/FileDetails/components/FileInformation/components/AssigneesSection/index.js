import { bool, string } from 'prop-types';
import i18next from 'i18next';
import cn from 'classnames';

import { useFileInformation, useFindModal } from '../../hooks';
import FileAssignees from '../FileAssignees';
import FindAssignee from '../FindAssignee';

import IconButton from '#components/IconButton';
import { assigneesPropType, credentialsPropType } from '#propTypes/file';

function AssigneesSection({
  assignees,
  legalCaseId,
  credentials,
  title,
  disabled,
  assigneePermission,
  ...props
}) {
  const { hasPermission } = useFileInformation(assignees, credentials, assigneePermission);
  const { setDisabled, findAssignee, handleAssign, handleClickOutside } = useFindModal();
  return (
    <div className="relative flex flex-row items-center justify-center gap-2">
      {title && <h className="text-sm font-bold">{title}</h>}
      <FileAssignees
        assignees={disabled ? [] : assignees}
        handleAssign={disabled ? null : handleAssign}
        credentials={credentials}
        emptyClassName="mr-6"
        contentClassName="absolute -ml-16"
        labelClassName="left-2/5"
        hasPermission={hasPermission}
      />
      {hasPermission && (
        <IconButton
          disabled={disabled}
          containerClassName="!h-6 !w-6"
          label={i18next.t(`FileDetails:${disabled ? 'cantAssign' : 'assign'}`)}
          onClick={handleAssign}
          buttonClassName={cn(
            'absolute !h-6 !w-6 !rounded bg-primary-300 hover:bg-primary-400 text-white -ml-6',
            disabled && '!bg-neutral-400'
          )}
          bottomLabel={disabled}
          labelClassName={cn('-ml-6', disabled ? '!-bottom-14 !font-normal !w-72 px-3' : '!bottom-8')}>
          {i18next.t('FileDetails:plus')}
        </IconButton>
      )}
      <FindAssignee
        isOpen={findAssignee}
        setDisabled={setDisabled}
        onClose={handleClickOutside}
        hasPermission={hasPermission}
        assignees={assignees}
        legalCaseId={legalCaseId}
        {...props}
      />
    </div>
  );
}

AssigneesSection.propTypes = {
  assigneePermission: bool,
  assignees: assigneesPropType,
  credentials: credentialsPropType,
  disabled: bool,
  legalCaseId: string,
  title: string
};

AssigneesSection.defaultProps = {
  disabled: false
};

export default AssigneesSection;
