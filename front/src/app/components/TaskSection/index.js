import { useEffect } from 'react';

import { useSearchAndFilter } from '../Table/hooks';
import FilterOptions from '../Table/components/FilterOptions';

import LoadingWrapper from '#components/LoadingWrapper';

import { getTasksSections } from './utils';
import { useTaskPusher, useTasks } from './hooks';
import { SEARCH_GROUP } from './constants';
import TaskModal from './TaskModal';
import TaskTable from './TaskTable';

function TaskSection(file) {
  const { filters, tasks, getFiles, createTask, deleteTask, editTask, status, legalCase, loading } =
    useTasks(file);

  const {
    values,
    searchValue,
    addValue,
    getValue,
    isChecked,
    removeValue,
    onSelect,
    setSearchValue,
    handleGetFiles
  } = useSearchAndFilter({ getFiles, filters, searchValues: SEARCH_GROUP });

  useTaskPusher(values, searchValue, SEARCH_GROUP);

  useEffect(() => {
    handleGetFiles();
  }, [searchValue]);

  return (
    <div className="w-full bg-table-row px-6 pb-6 pt-12">
      <LoadingWrapper loading={loading}>
        <FilterOptions
          searchValue={searchValue}
          searchBarPlaceholder={SEARCH_GROUP.placeholder}
          setSearchValue={setSearchValue}
          filterFiles={handleGetFiles}
          filters={filters}
          values={values}
          addValue={addValue}
          removeValue={removeValue}
          isChecked={isChecked}
          getValue={getValue}
          onSelect={onSelect}
        />
        {getTasksSections(tasks).map(({ key, ...props }) => (
          <TaskTable
            key={key}
            createTask={() => createTask(key)}
            deleteTask={deleteTask}
            editTask={editTask}
            {...props}
          />
        ))}
      </LoadingWrapper>
      <TaskModal status={status} legalCase={legalCase} />
    </div>
  );
}

export default TaskSection;
