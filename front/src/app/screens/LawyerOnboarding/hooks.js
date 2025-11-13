/* eslint-disable id-length */
import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import i18next from 'i18next';

import AuthActions from '#redux/Auth/actions';
import { mapUpdatedValues } from '#components/OnboardingStepper/components/OnboardingForm/mappers';
import { FINAL_FIELDS_PER_ROLE } from '#constants/onboarding';
import { ROLES } from '#constants/users';
import MixpanelService from '#services/MixpanelService';
import { MIXPANEL_EVENTS } from '#constants/mixpanel';
import { currentDate } from '#utils/date';
import { useStepperWrapper } from '#components/StepperWrapper/hooks';
import { useRedirect } from '#hooks/useRedirect';
import WorkspaceActions from '#redux/Workspace/actions';
import { ROUTES } from '#constants/routes';
import LocalStorage from '#services/LocalStorageService';
import { useMount } from '#hooks/useMount';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';
import UsersActions from '#redux/Users/actions';

import { getFields, mapFormValues } from './utils';
import { mapLawyerToOnboarding } from './mappers';
import { INVITATION_STEPS_IDS, STEPS_IDS } from './steps';

export const useLawyerOnboarding = () => {
  const dispatch = useDispatch();
  const invitation = LocalStorage.getInvitationManager();
  const isWorkspaceRedirect = LocalStorage.getWorkspaceRedirect();
  const handleRedirect = useRedirect();
  const [submitText, setSubmitText] = useState(i18next.t('LawyerOnboarding:skipStep'));
  const [loading, setLoading] = useState(false);
  const { currentUserLoading, currentUser } = useSelector(state => state.auth);
  const { getWorkspace: invitedWorkspace, getWorkspaceLoading } = useSelector(state => state.workspaces);
  const steps = useMemo(() => (invitation?.workspace ? INVITATION_STEPS_IDS : STEPS_IDS), [invitation]);
  const { currentStep, goToNextStepAction, goToPreviousStepAction, isFirstStep, isLastStep } =
    useStepperWrapper({
      steps,
      firstStep: steps[isWorkspaceRedirect ? 1 : 0]
    });

  const stepComponents = useMemo(
    () => getFields({ currentUser, currentStep, setSubmitText, invitedWorkspace }),
    [currentStep, currentUser, invitedWorkspace]
  );
  const { openModal: openPJNLoginModal } = useModal(MODALS.PJN_LOGIN_MODAL);

  useMount(() => {
    if (invitation?.workspace) {
      dispatch(
        WorkspaceActions.getWorkspaceById(invitation.workspace, () =>
          setSubmitText(i18next.t('WorkspaceCreationRedirect:redirect'))
        )
      );
    }
  });

  const createWorkspace = ({ workspaceName, workspacePicture, workspaceInvitees }, onSuccess) => {
    dispatch(
      WorkspaceActions.createWorkspace(
        {
          workspaceName,
          workspacePicture,
          workspaceInvitees
        },
        onSuccess
      )
    );
  };

  const sendWelcomeEmail = () => dispatch(UsersActions.sendWelcomeEmail());

  const triggerMixpanelAccountCreation = values =>
    MixpanelService.track(MIXPANEL_EVENTS.ACCOUNT_CREATED, {
      signupTimestamp: currentDate().toString(),
      userId: currentUser?.id,
      email: currentUser?.email,
      name: values?.name,
      surname: values?.surname
    });

  const triggerMixpanelWorkspaceCreation = (values, workspaceId) =>
    MixpanelService.track(MIXPANEL_EVENTS.WORKSPACE_CREATED, {
      workspaceId,
      userId: currentUser?.id,
      email: currentUser?.email,
      name: values?.name,
      surname: values?.surname
    });

  const onUpdateUser = (values, workspaceId) => () => {
    triggerMixpanelAccountCreation(values);
    triggerMixpanelWorkspaceCreation(values, workspaceId);
    sendWelcomeEmail();
    handleRedirect(ROUTES.WORKSPACE_CREATION_REDIRECT.path)();
  };

  const getUserValues = values =>
    mapUpdatedValues(mapFormValues(mapLawyerToOnboarding({ ...values, email: currentUser?.email })), {
      didOnboarding: true,
      termsAndConditions: process.env.REACT_APP_TERMS_AND_CONDITIONS_VERSION,
      ...FINAL_FIELDS_PER_ROLE[ROLES.LAWYER]
    });

  const normalSubmit = values => {
    setLoading(true);
    const tokenManager = LocalStorage.getTokenManager();
    LocalStorage.setTokenManager({
      ...tokenManager,
      justCompletedOnboarding: true
    });
    createWorkspace(values, response => {
      setLoading(false);
      dispatch(
        AuthActions.updateUser({
          user: getUserValues(values),
          shouldRedirect: false,
          onGettingUser: onUpdateUser(values, response?.data?.id)
        })
      );
    });
  };

  const acceptInvitation = values => () => {
    const workspace = invitation?.workspace;
    LocalStorage.removeInvitationManager();
    dispatch(
      WorkspaceActions.acceptInvitation(workspace, () => {
        dispatch(
          AuthActions.getCurrentUser(() => {
            openPJNLoginModal();
            triggerMixpanelAccountCreation(values);
            sendWelcomeEmail();
            handleRedirect(ROUTES.HOME.path)();
          }, false)
        );
      })
    );
  };

  const inviteSubmit = values => {
    setLoading(true);
    dispatch(
      AuthActions.updateUser({
        user: getUserValues(values),
        shouldRedirect: false,
        onGettingUser: acceptInvitation(values)
      })
    );
  };

  const submit = useMemo(
    () => (invitedWorkspace && !isWorkspaceRedirect ? inviteSubmit : normalSubmit),
    [invitedWorkspace, currentStep]
  );

  const onSubmit = values => {
    if (isLastStep()) {
      submit(values);
    } else {
      goToNextStepAction();
    }
  };

  return {
    currentUserLoading,
    getWorkspaceLoading,
    invitedWorkspace,
    currentUser,
    currentStep,
    goToPreviousStepAction,
    isFirstStep,
    isLastStep,
    stepComponents,
    submitText,
    loading,
    onSubmit
  };
};
