import cn from 'classnames';
import { useMemo, useState } from 'react';
import i18next from 'i18next';
import { pdf } from '@react-pdf/renderer';
import { func } from 'prop-types';
import { useSelector } from 'react-redux';

import ScheduleReport from '../ScheduleReport';

import CustomModal from '#components/CustomModal';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import { downloadFile } from '#utils/file';
import ButtonsContainer from '#components/ButtonsContainer';

import { DATES_TO_MODES, FIELDS } from './constants';
import ReportRangeSelect from './components/ReportRangeSelect';
import { useScheduleReport } from './hooks';
import DateRangeSelect from './components/DateRangeSelect';
import EventsFilter from './components/EventsFilter';
import { formatEvents, getButtons } from './utils';

function ScheduleReportModal({ getTasks }) {
  const {
    options,
    register,
    setValue,
    getValues,
    watch,
    control,
    errors,
    clearErrors,
    handleSubmit,
    onSelectWeek,
    events
  } = useScheduleReport({ getTasks });
  const workspaceTasksLoading = useSelector(state => state.tasks.workspaceTasksLoading);
  const [loading, setLoading] = useState(false);
  const mode = useMemo(() => DATES_TO_MODES[watch(FIELDS.REPORT_RANGE)], [watch(FIELDS.REPORT_RANGE)]);
  const formattedEvents = useMemo(
    () => formatEvents(events, watch(FIELDS.SELECTED_FILES)),
    [events, watch(FIELDS.SELECTED_FILES)]
  );
  const { closeModal } = useModal(MODALS.SCHEDULE_REPORT);

  const onSubmit = async () => {
    setLoading(true);
    const schedulePDF = await pdf(
      <ScheduleReport mode={mode} dates={watch(FIELDS.DATES)} events={formattedEvents} />
    ).toBlob();
    downloadFile(schedulePDF, `${i18next.t('ScheduleReport:agendaReport')}.pdf`);
    setLoading(false);
    closeModal();
  };

  return (
    <CustomModal
      modal={MODALS.SCHEDULE_REPORT}
      className="max-h-176 min-h-[540px] !w-150 !border-t-8 !border-solid !border-primary-300 px-8"
      closeButtonClassName="relative pt-3"
      headerClassName={cn('flex flex-row !justify-end !m-0')}>
      <form
        className="flex h-full flex-col items-center justify-start gap-6 pt-6"
        onSubmit={handleSubmit(onSubmit)}>
        <h2 className="text-center font-barlow text-2xl font-bold">{i18next.t('ScheduleReport:title')}</h2>
        <div className="max-h-121 min-h-80 w-full overflow-hidden border-y-2 border-solid border-neutral-300">
          <div className="h-full max-h-121 min-h-80 overflow-y-auto overflow-x-hidden">
            <h2 className="pb-2 pt-6 font-barlow text-xl font-bold">{i18next.t('ScheduleReport:date')}</h2>
            <div className="flex flex-col items-center justify-center gap-6 pt-6">
              <ReportRangeSelect register={register} options={options} setValue={setValue} watch={watch} />
              <DateRangeSelect
                register={register}
                watch={watch}
                setValue={setValue}
                onSelectWeek={onSelectWeek}
                hasEvents={!!events.length}
                mode={mode}
                errors={errors}
                clearErrors={clearErrors}
              />
            </div>
            <EventsFilter
              register={register}
              events={events}
              setValue={setValue}
              watch={watch}
              getValues={getValues}
              name={FIELDS.SELECTED_FILES}
              errors={errors}
              control={control}
              clearErrors={clearErrors}
            />
          </div>
        </div>
        <ButtonsContainer
          containerClassName="w-full flex flex-row justify-end items-center gap-4 pt-2 pb-8"
          buttons={getButtons(closeModal, loading || workspaceTasksLoading)}
        />
      </form>
    </CustomModal>
  );
}

ScheduleReportModal.propTypes = {
  getTasks: func
};

export default ScheduleReportModal;
