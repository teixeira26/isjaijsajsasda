import i18next from 'i18next';
import cn from 'classnames';

import LoadingWrapper from '#components/LoadingWrapper';
import StyledButton from '#components/StyledButton';
import { useRedirect } from '#hooks/useRedirect';
import { ROUTES } from '#constants/routes';
import { ReactComponent as Logo } from '#assets/logo.svg';
import AlertBanner from '#components/AlertBanner';

import { useWorkspaceInvitationRedirect } from './hooks';
import styles from './styles.module.scss';

function WorkspaceInvitationRedirect() {
  const expired = useWorkspaceInvitationRedirect();
  const handleRedirect = useRedirect();

  return (
    <LoadingWrapper loading={!expired}>
      {expired && (
        <div
          className={cn(
            styles.background,
            'relative flex h-screen w-full flex-row items-center justify-evenly overflow-hidden !bg-cover !bg-no-repeat'
          )}>
          <div className="flex h-96 w-146 flex-col items-center rounded-lg border-t-8 border-solid border-primary-300 bg-white px-32 shadow-3xl">
            <Logo className="mb-4 mt-8 h-10" />
            <p className="mb-8 text-center text-base text-primary-400">{i18next.t('Login:banner')}</p>
            <AlertBanner
              type="warning"
              className="mb-8"
              message={i18next.t('WorkspaceInvitationRedirect:expiredInvite')}
            />
            <p className="font-regular mb-8 text-center text-base text-neutral-700">
              {i18next.t('WorkspaceInvitationRedirect:contactOrCreate')}
            </p>
            <StyledButton className="!w-full" onClick={handleRedirect(ROUTES.HOME.path)}>
              {i18next.t('WorkspaceInvitationRedirect:returnToUbuntu')}
            </StyledButton>
          </div>
        </div>
      )}
    </LoadingWrapper>
  );
}

export default WorkspaceInvitationRedirect;
