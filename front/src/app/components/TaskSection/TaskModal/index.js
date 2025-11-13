import { shape, string } from 'prop-types';

import UbuntuModal from '#components/UbuntuModal';
import { MODALS } from '#redux/Modal/constants';
import ButtonsContainer from '#components/ButtonsContainer';
import LoadingWrapper from '#components/LoadingWrapper';
import { MODAL_MODE } from '#constants/modal';

import TaskDetails from './TaskDetails';
import TaskFiles from './TaskFiles';
import { useTaskModal } from './hooks';

function TaskModal({ status, legalCase }) {
  const {
    loading,
    buttons,
    headerComponents,
    components,
    titleStatusComponents,
    formProps,
    mode,
    legalCases,
    legalActions
  } = useTaskModal(status, legalCase);
  return (
    <UbuntuModal modal={MODALS.TASK_MODAL} className="!h-176 !w-300 !max-w-none !px-0 pb-6" hideCloseButton>
      <LoadingWrapper loading={loading}>
        <div className="flex h-full w-full flex-col justify-between">
          <form className="flex h-full w-full flex-col justify-between">
            <div className="relative flex h-20 w-full flex-row items-center justify-start gap-6 bg-neutral-100 p-6">
              {headerComponents.map(({ id, Component, dividerClassName, ...componentProps }) => (
                <>
                  <Component key={id} mode={mode} {...componentProps} {...formProps} />
                  {dividerClassName && <div className={dividerClassName} />}
                </>
              ))}
            </div>
            <div className="flex h-full w-full flex-row items-start justify-between gap-x-6 p-6">
              <div className="flex h-full w-1/2 flex-col items-start justify-start gap-4">
                <div className="flex w-full flex-wrap items-start justify-start gap-x-4">
                  {titleStatusComponents.map(({ id, Input, ...componentProps }) => (
                    <Input key={id} {...componentProps} {...formProps} />
                  ))}
                </div>
                {components.map(
                  ({ id, Input, hide, ...componentProps }) =>
                    !hide && <Input key={id} {...componentProps} {...formProps} />
                )}
              </div>
              <div className="flex h-full w-1/2 flex-col items-start justify-start gap-4">
                <TaskDetails
                  disableLegalCase={!!legalCase || mode === MODAL_MODE.EDIT}
                  mode={mode}
                  legalCases={legalCases}
                  legalActions={legalActions}
                  {...formProps}
                />
                <TaskFiles mode={mode} {...formProps} />
              </div>
            </div>
          </form>
          <ButtonsContainer
            buttons={buttons}
            containerClassName="flex w-full flex-row items-center justify-end gap-4 px-6"
          />
        </div>
      </LoadingWrapper>
    </UbuntuModal>
  );
}

TaskModal.propTypes = {
  legalCase: shape({ legalCaseId: string }),
  status: string
};

export default TaskModal;
