import { useDispatch, useSelector } from 'react-redux';

import { FINAL_FIELDS_PER_ROLE } from '#constants/onboarding';
import AuthActions from '#redux/Auth/actions';
import { ROUTES } from '#constants/routes';

import { mapUpdatedValues } from './mappers';

export const useOnboardingForm = ({
  currentStep,
  moveToStep,
  onboardingComponentsPerStep,
  mapFormValues,
  defaultValuesMapper,
  nextStep
}) => {
  const dispatch = useDispatch();
  const { currentUser, currentUserLoading } = useSelector(state => state.auth);

  const getDefaultValues = () => defaultValuesMapper(currentUser);

  const getComponents = ({ formState: { errors }, ...restFuncs }) =>
    onboardingComponentsPerStep(currentStep, { user: currentUser, errors, ...restFuncs });

  const handleSubmitPerStep = values => {
    const valuesToUpdate = mapFormValues(values, currentStep);
    const newStep = nextStep(currentStep);

    if (newStep) {
      moveToStep(newStep)();
    }

    const finishOnboardingFields = newStep
      ? {}
      : { didOnboarding: true, ...FINAL_FIELDS_PER_ROLE[currentUser?.role?.type] };

    dispatch(
      AuthActions.updateUser({
        user: mapUpdatedValues(valuesToUpdate, finishOnboardingFields),
        shouldRedirect: !newStep,
        redirectTo: ROUTES.HOME.path
      })
    );
  };

  return {
    getDefaultValues,
    currentUserLoading,
    getComponents,
    onSubmit: handleSubmitPerStep
  };
};
