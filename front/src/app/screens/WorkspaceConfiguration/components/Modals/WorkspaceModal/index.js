import { useState } from 'react';
import { useSelector } from 'react-redux';
import { func, string } from 'prop-types';

import { useModal } from '#hooks/useModal';
import ComponentsList from '#components/ComponentsList';
import Button from '#components/Button';
import UbuntuModal from '#components/UbuntuModal';
import { getButtons } from '#screens/Workspace/components/Modals/utils';

function WorkspaceModal({
  title,
  subtitle,
  description,
  primaryAction,
  secondaryAction,
  primaryText,
  secondaryText,
  modal
}) {
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const { closeModal } = useModal(modal);
  const [loading, setLoading] = useState(false);

  const handleCloseModal = () => {
    setLoading(false);
    closeModal();
  };

  const handlePrimaryAction = () => {
    setLoading(true);
    primaryAction(handleCloseModal);
  };

  return (
    <UbuntuModal modal={modal} className="!w-240 !h-auto">
      <div className="flex flex-col items-center justify-center py-6">
        <h2 className="my-6 font-barlow text-2xl font-bold">{title}</h2>
        <div className="w-full rounded-lg bg-neutral-190 p-3 text-center">
          {subtitle}
          <span className="font-bold">{currentWorkspace.name}</span>
        </div>
        <p className="my-6 text-center">{description}</p>
        <ComponentsList
          containerClassName="w-full gap-4 flex flex-row items-center justify-center mt-7"
          childrens={getButtons({
            onClose: handleCloseModal,
            primaryAction: handlePrimaryAction,
            primaryText,
            secondaryText,
            secondaryAction,
            loading
          })}
          component={Button}
        />
      </div>
    </UbuntuModal>
  );
}

WorkspaceModal.propTypes = {
  description: string,
  modal: string,
  primaryAction: func,
  primaryText: string,
  secondaryAction: func,
  secondaryText: string,
  subtitle: string,
  title: string
};

export default WorkspaceModal;
