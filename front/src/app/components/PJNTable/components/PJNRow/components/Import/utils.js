/* eslint-disable id-length */
import i18next from 'i18next';

import { ReactComponent as Note } from '#assets/note.svg';
import { ReactComponent as ActiveNote } from '#assets/active-note.svg';
import { ReactComponent as InactiveNote } from '#assets/inactive-note.svg';
import { ReactComponent as Bell } from '#assets/bell.svg';
import { ReactComponent as ActiveBell } from '#assets/active-bell.svg';
import { ReactComponent as InactiveBell } from '#assets/inactive-bell.svg';
import { ReactComponent as Clock } from '#assets/clock.svg';
import check from '#assets/lottie-animations/check.json';
import loading from '#assets/lottie-animations/loading.json';
import Loading from '#components/LoadingWrapper/components/Loading/index';
import ImportFail from '#components/ImportFail';
import IconButton from '#components/IconButton';
import { shouldShowImportComponent } from '#models/cases';
import { cardsNotificationsisActive } from '#models/notifications';
import { isEmptyElement } from '#utils/array';
import { IMPORT_STATES } from '#constants/legalCases';

import styles from './styles.module.scss';
import { CHECK_ANIMATION_SIZE, IMPORT_COMPONENTS_IDS, LOADING_ANIMATION_SIZE } from './constants';

const hasSomethingToNotifyByGeneralActionsConfig = actionsNotifications =>
  actionsNotifications?.isActive && !isEmptyElement(actionsNotifications?.statesToNotify);

const hasSomethingToNotifyByGeneralConfig = (generalNotificationConfig, isFavorite) =>
  cardsNotificationsisActive(generalNotificationConfig?.cardsNotifications, isFavorite) ||
  hasSomethingToNotifyByGeneralActionsConfig(generalNotificationConfig?.actionsNotifications?.allFiles) ||
  (isFavorite &&
    hasSomethingToNotifyByGeneralActionsConfig(
      generalNotificationConfig?.actionsNotifications?.favouriteFiles
    ));

const hasSomethingToNotifyByParticularConfig = particularNotificationConfig =>
  particularNotificationConfig?.cardNotificationIsActive ||
  !isEmptyElement(particularNotificationConfig?.actionNotificationsStatesToNotify);

export const hasSomethingToNotify = (particularNotificationConfig, generalNotificationConfig, isFavorite) =>
  particularNotificationConfig
    ? hasSomethingToNotifyByParticularConfig(particularNotificationConfig, isFavorite)
    : hasSomethingToNotifyByGeneralConfig(generalNotificationConfig, isFavorite);

export const getComponents = ({
  isActiveNote,
  isInactiveNote,
  addNoteFunction,
  setFileToConfigurate,
  hasToNotify,
  hasLeaveNotePermission,
  isImported,
  isPublic,
  importState,
  importFile,
  fileNotFound,
  cancelImport
}) => {
  const { NoteIconComponent, noteText } = isActiveNote
    ? {
        noteText: i18next.t('Buttons:removeNote'),
        NoteIconComponent: ActiveNote
      }
    : {
        noteText: i18next.t('Buttons:addNote'),
        NoteIconComponent: Note
      };

  const components = [
    {
      id: IMPORT_COMPONENTS_IDS.LOADING,
      Component: Loading,
      componentProps: {
        className: styles.loading,
        animation: loading,
        lottieStyle: {
          height: LOADING_ANIMATION_SIZE,
          width: LOADING_ANIMATION_SIZE,
          margin: '0'
        }
      },
      importState: IMPORT_STATES.LOADING
    },
    {
      id: IMPORT_COMPONENTS_IDS.SCHEDULED,
      Component: IconButton,
      componentProps: {
        children: <Clock className={styles.clockIcon} />,
        label: i18next.t('Buttons:waiting')
      },
      importState: IMPORT_STATES.SCHEDULED
    },
    {
      id: IMPORT_COMPONENTS_IDS.FAILED,
      Component: ImportFail,
      componentProps: {
        onRetry: importFile,
        onCancel: cancelImport,
        fileNotFound
      },
      importState: IMPORT_STATES.FAILED
    },
    {
      id: IMPORT_COMPONENTS_IDS.SUCCESS,
      Component: Loading,
      componentProps: {
        className: styles.success,
        animation: check,
        lottieStyle: {
          height: CHECK_ANIMATION_SIZE,
          width: CHECK_ANIMATION_SIZE,
          margin: '0'
        },
        loop: false
      },
      importState: IMPORT_STATES.SUCCESS
    },
    {
      id: IMPORT_COMPONENTS_IDS.ADD_NOTE,
      Icon: NoteIconComponent,
      Component: InactiveNote,
      label: noteText,
      onClick: addNoteFunction,
      importState: IMPORT_STATES.IMPORTED,
      showWhenImported: true,
      hideIfPublic: true,
      isIconButton: hasLeaveNotePermission,
      containerClassName: 'flex flex-row items-center h-9 w-9 justify-center'
    },
    {
      id: IMPORT_COMPONENTS_IDS.NOTIFY,
      Icon: hasToNotify ? ActiveBell : Bell,
      Component: InactiveBell,
      label: i18next.t('Buttons:notify'),
      onClick: setFileToConfigurate,
      importState: IMPORT_STATES.IMPORTED,
      isIconButton: !isInactiveNote,
      containerClassName: 'flex flex-row items-center h-9 w-9 justify-center',
      showWhenImported: true
    }
  ];
  return components.filter(component =>
    shouldShowImportComponent({ component, importState, isImported, isPublic })
  );
};
