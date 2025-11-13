import i18next from 'i18next';
import { useMemo } from 'react';

import { taskPropType } from '../propTypes';
import TaskStatus from '../TaskStatus';

import { useFindModal } from '#components/FileDetails/components/FileInformation/hooks';
import FindAssignee from '#components/FileDetails/components/FileInformation/components/FindAssignee';
import { buildDateDDMM } from '#utils/date';
import RowOptions from '#components/EvidenceTables/components/RowOptions';
import FileAssignees from '#components/FileDetails/components/FileInformation/components/FileAssignees';

import { TYPE_COLOR } from './constants';
import { getAssigneesMargin, getLabelMargin, getLabelPosition } from './utils';

function TaskRow({ title, status, taskType, assignees, startDate, endDate, ...props }) {
  const { stroke, color } = TYPE_COLOR[taskType];
  const { setDisabled, findAssignee, handleAssign, handleClickOutside } = useFindModal();
  const assigneesAmount = useMemo(() => assignees?.length, [assignees]);
  return (
    <div className="grid h-16 w-full grid-cols-[500px_180px_140px_120px_120px_48px] items-center justify-between rounded-xl bg-white">
      <TaskStatus label={title} value={status} className="pl-6" />
      <div
        className={`flex h-8 w-full flex-row items-center justify-center rounded border-l-4 font-bold text-neutral-700 ${stroke} ${color}`}>
        {i18next.t(`TaskType:${taskType}`)}
      </div>
      <div className="relative w-full">
        <FileAssignees
          assignees={assignees}
          handleAssign={handleAssign}
          containerClassName={`w-full z-10 ${getAssigneesMargin(assigneesAmount)}`}
          contentClassName="absolute -ml-16"
          labelClassName={`${getLabelPosition(assigneesAmount)} ${getLabelMargin(assigneesAmount)}`}
          emptyClassName="!w-full"
          hasPermission
        />
        <FindAssignee
          isOpen={findAssignee}
          setDisabled={setDisabled}
          onClose={handleClickOutside}
          hasPermission={false}
          assignees={assignees}
          onlyAssigneesSection
          containerClassName="mt-0 -ml-14"
        />
      </div>

      {[startDate, endDate].map(date => (
        <div
          key={date}
          className="flex w-full flex-row items-center justify-center text-sm font-bold text-neutral-700">
          {date ? buildDateDDMM(new Date(date)) : null}
        </div>
      ))}
      <RowOptions className="w-full" {...props} />
    </div>
  );
}

TaskRow.propTypes = taskPropType;

export default TaskRow;
