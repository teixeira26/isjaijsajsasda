import i18next from 'i18next';
import { func } from 'prop-types';

import { taskPropType } from '../propTypes';
import TaskHeader from '../TaskHeader';
import TaskRow from '../TaskRow';

import { ReactComponent as PlusIcon } from '#assets/green-plus.svg';
import { isEmptyElement } from '#utils/array';

function TaskTable({ tasks, deleteTask, createTask, editTask, ...props }) {
  return (
    <div className="mt-10 flex h-auto min-h-32 w-full flex-col gap-1">
      <TaskHeader amount={tasks?.length} {...props} />
      {!isEmptyElement(tasks) &&
        tasks?.map(({ id, ...taskProps }) => (
          <TaskRow
            key={id}
            onDelete={() => deleteTask(id)}
            onEdit={() => editTask({ id, ...taskProps })}
            {...taskProps}
          />
        ))}
      <button type="button" onClick={createTask} className="flex h-9 w-36 flex-row items-center gap-3">
        <PlusIcon />
        <span className="text-lg font-bold text-primary-300">{i18next.t('Task:newTask')}</span>
      </button>
    </div>
  );
}

TaskTable.propTypes = {
  createTask: func,
  deleteTask: func,
  editTask: func,
  tasks: taskPropType
};

export default TaskTable;
