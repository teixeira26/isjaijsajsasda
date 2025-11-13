import i18next from 'i18next';
import { useDispatch, useSelector } from 'react-redux';
import { push } from 'connected-react-router';

import workspaceIcon from '#assets/workspace.svg';
import questionIcon from '#assets/question-mark.svg';
import StyledButton from '#components/StyledButton';
import { BUTTON_INTENTS, BUTTON_SIZES } from '#components/StyledButton/constants';
import { useHover } from '#hooks/useHover';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';
import { ROUTES } from '#constants/routes';

import { getRoleButton } from './utils';

function WorkspaceHeader() {
  const dispatch = useDispatch();
  const [isShown, setIsShown] = useHover();
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const currentUser = useSelector(state => state.auth.currentUser);
  const { openModalWithData } = useModal(MODALS.ABANDON_WORKSPACE_MODAL);
  const handleConfigure = () => dispatch(push(ROUTES.WORKSPACE_CONFIGURATION.path));

  const { title, icon, onClick } = getRoleButton(
    currentUser?.role.type,
    () => openModalWithData({ id: currentUser?.id, role: currentUser?.role.type }),
    handleConfigure
  );

  return (
    <div className="my-8 flex h-32 w-full flex-row items-center justify-between rounded-lg border border-neutral-300 p-6">
      <div className="flex flex-row items-center">
        <img src={currentWorkspace?.picture || workspaceIcon} className="mr-4 w-20 max-w-none rounded-full" />
        <div className="flex flex-col">
          <span className="w-full font-barlow text-lg font-bold leading-6 text-neutral-700">
            {currentWorkspace?.name}
          </span>
          <div className="flex flex-row whitespace-nowrap font-nunito text-sm leading-5 text-neutral-700">
            <span className="font-normal">{i18next.t('Workspace:description')}</span>
            <span className="mx-1 font-bold">{i18next.t(`Workspace:role${currentUser?.role.type}`)}</span>
            <div
              onMouseEnter={setIsShown(true)}
              onMouseLeave={setIsShown(false)}
              className="relative flex flex-col items-center">
              <img src={questionIcon} className="max-w-none" />
              {isShown && (
                <div className='absolute left-1/2 top-0  z-10 mt-6 flex w-80 -translate-x-2/4 flex-col items-center rounded bg-neutral-700 p-3 text-sm text-white content-[""] after:absolute after:bottom-[calc(100%+4px)] after:left-1/2 after:-m-1 after:border-4 after:border-solid after:border-transparent after:border-b-neutral-700 after:content-[""]'>
                  <span className="w-full whitespace-normal">
                    {i18next.t(`Workspace:tooltip${currentUser?.role.type}`)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <StyledButton
        className="!w-80"
        onClick={onClick}
        Icon={icon}
        size={BUTTON_SIZES.SMALL}
        intent={BUTTON_INTENTS.SECONDARY}>
        {title}
      </StyledButton>
    </div>
  );
}

export default WorkspaceHeader;
