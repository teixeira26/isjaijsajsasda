import i18next from 'i18next';
import { useSelector } from 'react-redux';

import { ReactComponent as Clipboard } from '#assets/clipboard.svg';
import { ReactComponent as Add } from '#assets/add-2.svg';
import { ReactComponent as Download } from '#assets/download-file.svg';
import CalendarEventModal from '#components/CalendarEventModal';
import ResultModal from '#components/ResultModal';
import BigCalendar from '#components/BigCalendar';
import { mapTasks } from '#models/calendar';
import StyledButton from '#components/StyledButton';
import { BUTTON_INTENTS, BUTTON_SIZES } from '#components/StyledButton/constants';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';
import TaskModal from '#components/TaskSection/TaskModal';
import { useSearchAndFilter } from '#components/Table/hooks';
import Filters from '#components/Filters';
import LoadingWrapper from '#components/LoadingWrapper';
import { isEmptyElement } from '#utils/array';
import FilterBadges from '#components/FilterButton/components/FilterBadges';
import { useUbuntuToast } from '#hooks/useUbuntuToast';
import { TOAST_TYPES } from '#constants/toast';

import { useSchedule, useDeleteEvent } from './hooks';
import ScheduleReportModal from './components/ScheduleReportModal';

function Schedule() {
  const {
    status,
    tasks,
    filters,
    defaultDate,
    loading,
    resetSearches,
    getFiles,
    onSelectTask,
    onNavigate,
    createTask
  } = useSchedule();

  const {
    values,
    mappedOptions,
    onFilterChange,
    addValue,
    getValue,
    isChecked,
    removeValue,
    onSelect,
    handleGetFiles
  } = useSearchAndFilter({
    getFiles,
    filters
  });

  const { resultModalProps } = useDeleteEvent();
  const { openModal, isOpen: isOpenScheduleReportModal } = useModal(MODALS.SCHEDULE_REPORT);
  const { showToast } = useUbuntuToast({
    type: TOAST_TYPES.SUCCESS,
    title: i18next.t('Calendar:copySuccessTitle'),
    subtitle: i18next.t('Calendar:copySuccessSubtitle')
  });
  const USER_ID = useSelector(state => state.auth.currentUser?.id);
  const handleCopyToClipboard = () => {
    const calendarUrl = `${process.env.REACT_APP_API_URL}tasks/users/${USER_ID}/export.ics`;
    navigator.clipboard.writeText(calendarUrl).then(() => showToast());
  };

  return (
    <div className="relative w-full overflow-hidden bg-white px-12 pb-8 pt-15">
      <p className="relative font-barlow text-2xl font-bold uppercase after:absolute after:-bottom-1 after:left-0 after:h-1 after:w-10 after:bg-primary-200">
        {i18next.t('Calendar:title')}
      </p>
      <LoadingWrapper loading={loading}>
        <div className="mb-4 flex w-full flex-row justify-between pt-8">
          <Filters
            containerClassName="!w-64"
            filters={filters}
            values={values}
            addValue={addValue}
            removeValue={removeValue}
            isChecked={isChecked}
            getValue={getValue}
            filterFiles={handleGetFiles}
            onSelect={onSelect}
            onCloseFilters={resetSearches}
          />
          <div className="flex flex-row">
            <StyledButton
              className="ml-4 mr-4 !w-56"
              Icon={Clipboard}
              onClick={handleCopyToClipboard}
              intent={BUTTON_INTENTS.SECONDARY}
              size={BUTTON_SIZES.SMALL}>
              {i18next.t('Calendar:export')}
            </StyledButton>
          </div>
          <div className="flex flex-row">
            <StyledButton
              className="!w-56"
              Icon={Download}
              onClick={openModal}
              intent={BUTTON_INTENTS.SECONDARY}
              size={BUTTON_SIZES.SMALL}>
              {i18next.t('Calendar:downloadSchedule')}
            </StyledButton>
          </div>
        </div>
        {!isEmptyElement(mappedOptions) && (
          <FilterBadges options={mappedOptions} removeValue={onFilterChange} />
        )}
        <BigCalendar
          events={mapTasks(tasks)}
          onSelectEvent={onSelectTask}
          date={defaultDate}
          onNavigate={onNavigate}
        />
        <StyledButton
          className="absolute bottom-[8%] right-[6%] [&>svg>path]:fill-white"
          onClick={createTask}
          Icon={Add}>
          {i18next.t('Calendar:createTask')}
        </StyledButton>
        {isOpenScheduleReportModal && <ScheduleReportModal getTasks={handleGetFiles} />}
        <CalendarEventModal />
        <TaskModal status={status} />
        <ResultModal {...resultModalProps} />
      </LoadingWrapper>
    </div>
  );
}

export default Schedule;
