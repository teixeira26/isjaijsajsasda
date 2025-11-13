import i18next from 'i18next';
import cn from 'classnames';
import { parsePhoneNumber } from 'libphonenumber-js';

import MappingFormInput from '#components/MappingFormInput';
import { filterNonAdmittedKeys } from '#utils/object';
import { requiredValidation, trueValidation } from '#utils/validations';
import LocalStorage from '#services/LocalStorageService';
import { NAME_IDS } from '#constants/users';
import StyledButton from '#components/StyledButton';
import workspaceAvatar from '#assets/workspace-placeholder.svg';
import WorkspaceInfo from '#components/WorkspaceInfo';
import { openNewWindow } from '#utils/window';
import ConfirmCancelCheckbox from '#components/ConfirmCancelCheckbox';

import { EXTRA_FIELDS, SYSTEMS_FIELDS } from './constants';
import styles from './styles.module.scss';
import { INVITATION_STEPS, STEPS } from './steps';
import ProfilePictureField from './components/ProfilePictureField';
import Subtitle from './components/Subtitle';
import MultipleRoleEmailInput from './components/MultipleRoleEmailInput';
import RoleInformation from './components/RoleInformation';

export const KEYS_TO_FILTER = Object.values(SYSTEMS_FIELDS);

export const KEYS_WRAPPED_IN_ROLE_FIELDS = {
  CUIT: 'cuit',
  EMAILS_TO_NOTIFY: 'emailsToNotify'
};

export const MAPPER_PER_WRAPPED_KEY = {
  [KEYS_WRAPPED_IN_ROLE_FIELDS.CUIT]: cuit => cuit,
  [KEYS_WRAPPED_IN_ROLE_FIELDS.EMAILS_TO_NOTIFY]: emailsToNotify =>
    emailsToNotify?.map(email => ({ email, isActive: true }))
};

export const mapFormValues = values => {
  const valuesToSubmit = filterNonAdmittedKeys(values, KEYS_TO_FILTER);
  const returnObj = { role: { roleFields: {} } };

  Object.keys(valuesToSubmit).forEach(key => {
    const value = valuesToSubmit[key];
    if (Object.values(KEYS_WRAPPED_IN_ROLE_FIELDS).includes(key)) {
      const mapper = MAPPER_PER_WRAPPED_KEY[key];
      returnObj.role.roleFields = { ...returnObj.role.roleFields, [key]: mapper(value) };
    } else {
      returnObj[key] = value;
    }
  });

  return returnObj;
};

export const backupFormValues = watch => () => {
  LocalStorage.setOnboardingFormValues(watch());
};

export const getDefaultValues = user => () => ({
  name: user?.name,
  surname: user?.surname,
  phone: user?.phone,
  [EXTRA_FIELDS.WORKSPACE_INVITEES]: []
});

const nameField = (errors, id, validation, props) => ({
  name: id,
  Component: MappingFormInput,
  label: i18next.t(`Profile:${id}`),
  placeholder: i18next.t(`LawyerOnboarding:${id}Placeholder`),
  validation: validation ? validation : requiredValidation(i18next.t('Profile:requiredField')),
  ...props
});

export const getFields =
  ({ currentUser, currentStep, setSubmitText, invitedWorkspace }) =>
  ({ watch, setValue, formState: { errors }, register, clearErrors }) =>
    ({
      [STEPS.USER_INFORMATION]: [
        {
          Component: Subtitle,
          firstText: i18next.t('LawyerOnboarding:enterYourInformation')
        },
        {
          Component: ProfilePictureField,
          name: EXTRA_FIELDS.PICTURE,
          picture: currentUser?.picture,
          firstText: i18next.t('LawyerOnboarding:photoForProfile'),
          secondText: i18next.t('LawyerOnboarding:optional'),
          pictureClassName: styles.pictureContainer,
          editButtonClassName: styles.editButton,
          onOpenModal: backupFormValues(watch)
        },
        nameField(errors, NAME_IDS.NAME),
        nameField(errors, NAME_IDS.SURNAME),
        nameField(errors, NAME_IDS.PHONE, {
          validate: value => {
            if (!value) {
              return i18next.t('Profile:requiredField');
            }
            try {
              const phoneNumber = parsePhoneNumber(value, { defaultCountry: 'AR', extract: false });
              return phoneNumber?.isPossible() || i18next.t('Profile:invalidPhone');
            } catch (error) {
              return i18next.t('Profile:invalidPhone');
            }
          }
        }),
        {
          name: EXTRA_FIELDS.TERMS_AND_CONDITIONS,
          Component: ConfirmCancelCheckbox,
          label: i18next.t('LawyerOnboarding:termsAndConditions'),
          link: i18next.t('LawyerOnboarding:termsAndConditionsLink'),
          validation: trueValidation,
          errorLabel: i18next.t('LawyerOnboarding:termsAndConditionsRequired'),
          onLinkClick: () => openNewWindow(process.env.REACT_APP_TERMS_AND_CONDITIONS_URL),
          defaultChecked: watch(EXTRA_FIELDS.TERMS_AND_CONDITIONS),
          watch,
          setValue,
          register,
          errors,
          clearErrors
        }
      ],
      [STEPS.WORKSPACE_INFORMATION]: [
        {
          Component: Subtitle,
          firstText: i18next.t('LawyerOnboarding:createWorkspace'),
          secondText: i18next.t('LawyerOnboarding:createWorkspaceSubtitle')
        },
        {
          Component: ProfilePictureField,
          name: EXTRA_FIELDS.WORKSPACE_PICTURE,
          picture: watch(EXTRA_FIELDS.WORKSPACE_PICTURE),
          pictureClassName: styles.pictureContainer,
          editButtonClassName: styles.editButton,
          firstText: i18next.t('LawyerOnboarding:workspacePicture'),
          secondText: i18next.t('LawyerOnboarding:optional'),
          placeholderAvatar: workspaceAvatar,
          onSuccessfulUpload: url => setValue(EXTRA_FIELDS.WORKSPACE_PICTURE, url),
          updateUser: false,
          onOpenModal: backupFormValues(watch)
        },
        nameField(errors, EXTRA_FIELDS.WORKSPACE_NAME)
      ],
      [STEPS.WORKSPACE_MEMBERS]: [
        {
          Component: Subtitle,
          firstText: i18next.t('LawyerOnboarding:inviteUsersTitle'),
          secondText: i18next.t('LawyerOnboarding:createWorkspaceSubtitle'),
          className: '!pb-6'
        },
        {
          Component: RoleInformation
        },
        {
          Component: MultipleRoleEmailInput,
          name: EXTRA_FIELDS.WORKSPACE_INVITEES,
          setSubmitText
        }
      ],
      [INVITATION_STEPS.WORKSPACE_INVITATION]: [
        {
          Component: Subtitle,
          firstText: i18next.t('UbuntuWelcome:welcomeToUbuntu'),
          secondText: i18next.t('WorkspaceCreationRedirect:successMessage'),
          className: '!gap-4'
        },
        {
          Component: WorkspaceInfo,
          workspace: invitedWorkspace,
          role: invitedWorkspace?.inviteId?.role,
          className: '!h-40'
        }
      ]
    }[currentStep]);

export const getButtons =
  ({ isFirstStep, isLastStep, goToPreviousStepAction, submitText, loading }) =>
  () =>
    [
      {
        key: 'back',
        type: 'button',
        Component: StyledButton,
        intent: 'secondary',
        className: cn('!w-full', { invisible: isFirstStep() }),
        children: i18next.t('LawyerOnboarding:back'),
        onClick: goToPreviousStepAction
      },
      {
        key: 'start',
        type: 'submit',
        Component: StyledButton,
        className: '!w-full',
        loading,
        children: isLastStep() ? submitText : i18next.t('LawyerOnboarding:next')
      }
    ];
