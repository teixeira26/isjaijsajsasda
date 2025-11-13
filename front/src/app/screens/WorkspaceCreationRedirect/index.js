import i18next from 'i18next';
import { useSelector } from 'react-redux';
import cn from 'classnames';

import StyledButton from '#components/StyledButton';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import { useRedirect } from '#hooks/useRedirect';
import { ROUTES } from '#constants/routes';
import LocalStorage from '#services/LocalStorageService';
import { ReactComponent as Logo } from '#assets/logo.svg';
import WorkspaceInfo from '#components/WorkspaceInfo';
import Subtitle from '#screens/LawyerOnboarding/components/Subtitle';
import { ROLES } from '#constants/users';

import styles from './styles.module.scss';

function WorkspaceCreationRedirect() {
  const workspace = useSelector(state => state.workspaces?.currentWorkspace);
  const { openModal } = useModal(MODALS.PJN_LOGIN_MODAL);
  const handleRedirect = useRedirect();

  const handleOnClick = () => {
    // TODO: check if modal has to be opened (if user has already done onboarding once)
    openModal();
    const tokenManager = LocalStorage.getTokenManager();
    LocalStorage.setTokenManager({
      ...tokenManager,
      justCompletedOnboarding: false
    });
    handleRedirect(ROUTES.HOME.path)();
  };

  return (
    <div
      className={cn(
        styles.background,
        'relative flex h-screen w-full flex-row items-center justify-evenly overflow-hidden !bg-cover !bg-no-repeat'
      )}>
      <div className="flex h-fit w-146 flex-col items-center gap-6 rounded-lg border-t-8 border-primary-300 bg-white px-3 py-12 shadow-xl sm:h-full sm:w-full sm:justify-between sm:rounded-none sm:px-8 sm:py-24 xs:px-5 xs:py-12">
        <Logo className="h-10" />
        <div className="w-[504px] sm:w-full">
          <Subtitle firstText={i18next.t('WorkspaceCreationRedirect:success')} className="!pb-4" />
          <span className="mb-4 text-center text-base font-normal text-neutral-700">
            {i18next.t('WorkspaceCreationRedirect:enjoy')}
            <span className="mx-1 inline font-bold">{i18next.t('WorkspaceCreationRedirect:freeTrial')}</span>
            <span className="inline font-normal">
              {i18next.t('WorkspaceCreationRedirect:successMessage')}
            </span>
          </span>
          <WorkspaceInfo workspace={workspace} role={ROLES.OWNER} className="!h-40" />
          <div className="mt-6 flex w-full flex-row items-center justify-end">
            <StyledButton className="!w-1/2" onClick={handleOnClick}>
              {i18next.t('WorkspaceCreationRedirect:redirect')}
            </StyledButton>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WorkspaceCreationRedirect;
