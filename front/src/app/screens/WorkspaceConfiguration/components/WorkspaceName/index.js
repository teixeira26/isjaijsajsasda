import { shape, string } from 'prop-types';
import i18next from 'i18next';

import IconButton from '#components/IconButton';
import { ReactComponent as Edit } from '#assets/edit.svg';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';

function WorkspaceName({ workspace }) {
  const { openModal } = useModal(MODALS.EDIT_WORKSPACE_NAME_MODAL);

  return (
    <div className="mb-3 flex flex-row justify-start">
      <h3 className="flex h-9 w-96 flex-row items-center text-xl font-bold text-neutral-700">
        {i18next.t('WorkspaceConfiguration:name')}
      </h3>
      <div className="flex flex-col">
        <div className="mb-6 flex flex-row items-center justify-between">
          <span className="mr-12 text-base text-neutral-700">{workspace?.name}</span>
          <IconButton label={i18next.t('Profile:editName')} onClick={openModal}>
            <Edit />
          </IconButton>
        </div>
      </div>
    </div>
  );
}

WorkspaceName.propTypes = {
  workspace: shape({
    name: string
  })
};

export default WorkspaceName;
