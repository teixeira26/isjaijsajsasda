import { useSelector } from 'react-redux';
import { bool, func, string } from 'prop-types';

import IconButton from '#components/IconButton';
import ImportIcon from '#components/ImportIcon';
import { particularNotificationConfigPropType } from '#propTypes/notifications';
import { useDisableButtonWrapper } from '#hooks/useDisableButtonWrapper';
import { assigneesPropType } from '#propTypes/file';

import { useConfigurateNotifications, useImport } from './hooks';
import { getComponents, hasSomethingToNotify } from './utils';

function Import({
  leaveNote,
  fileId,
  fileNumber,
  particularNotificationConfig,
  isFavorite,
  getFiles,
  importState,
  isImported,
  importFile,
  cancelImport,
  isAssigned,
  hasLeaveNotePermission,
  fileNotFound,
  deleteFileAction,
  ...props
}) {
  const currentUser = useSelector(state => state.auth.currentUser);
  const { isActiveNote, addNoteFunction } = useImport({ leaveNote, fileId });
  const { setFileToConfigurate } = useConfigurateNotifications({
    fileNumber,
    fileId,
    particularNotificationConfig,
    getFiles,
    isFavorite
  });

  const setFileToConfigurateAction = useDisableButtonWrapper(setFileToConfigurate);

  const components = getComponents({
    isActiveNote,
    isInactiveNote: !isAssigned,
    addNoteFunction,
    setFileToConfigurate: setFileToConfigurateAction,
    importState,
    isImported,
    importFile,
    hasLeaveNotePermission,
    cancelImport,
    fileNotFound,
    hasToNotify: hasSomethingToNotify(
      particularNotificationConfig,
      currentUser?.role?.roleFields?.notificationsConfiguration,
      isFavorite
    ),
    deleteFileAction
  });

  return (
    <div className="flex flex-row">
      <ImportIcon
        isImported={isImported}
        importState={importState}
        importFile={importFile}
        deleteFileAction={deleteFileAction}
        {...props}>
        {components.map(
          ({ id, Icon, label, onClick, isIconButton, Component, containerClassName, componentProps }) =>
            isIconButton ? (
              <IconButton key={id} label={label} onClick={onClick}>
                <Icon />
              </IconButton>
            ) : (
              <div key={id} className={containerClassName}>
                <Component {...componentProps} />
              </div>
            )
        )}
      </ImportIcon>
      {/* <IconButton
        key={IMPORT_COMPONENTS_IDS.DELETE}
        label={i18next.t('Buttons:delete')}
        onClick={deleteFileAction}>
        <Delete />
      </IconButton>
      */}
      {/* Commented out because this is an unwanted feature */}
    </div>
  );
}

Import.defaultProps = {
  isAssigned: false
};

Import.propTypes = {
  assignees: assigneesPropType,
  cancelImport: func,
  deleteFileAction: func,
  fileId: string,
  fileNotFound: bool,
  fileNumber: string,
  getFiles: func,
  hasLeaveNotePermission: bool,
  importFile: func,
  importState: string,
  isAssigned: bool,
  isFavorite: bool,
  isImported: bool,
  leaveNote: bool,
  particularNotificationConfig: particularNotificationConfigPropType
};

export default Import;
