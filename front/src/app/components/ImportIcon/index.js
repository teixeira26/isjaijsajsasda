/* eslint-disable react/jsx-indent */
import i18next from 'i18next';
import { bool, func, string } from 'prop-types';
import { useSelector } from 'react-redux';
import { useMemo } from 'react';

import { ReactComponent as Import } from '#assets/import.svg';
import IconButton from '#components/IconButton';
import InteractiveTooltip from '#components/InteractiveTooltip';
import { IMPORT_STATES_SHOWN } from '#constants/legalCases';
import { isCollaborator } from '#models/workspace';

function ImportIcon({ isImported, importState, importFile, error, setError, children, tooltipContainer }) {
  const currentUser = useSelector(state => state.auth.currentUser);
  const hasPermissionToImport = useMemo(() => !isCollaborator(currentUser?.role.type), [currentUser]);
  const shouldShowImportButton = hasPermissionToImport;

  const shouldShowImportStates = IMPORT_STATES_SHOWN.includes(importState) && hasPermissionToImport;

  return isImported || shouldShowImportStates
    ? children
    : shouldShowImportButton && (
        <>
          <IconButton onClick={importFile} label={i18next.t('Buttons:import')}>
            <Import />
          </IconButton>
          <InteractiveTooltip
            isOpen={error}
            message={i18next.t('ImportIcon:message')}
            containerClassName={tooltipContainer}
            onClose={() => setError(false)}
          />
        </>
      );
}

ImportIcon.propTypes = {
  error: bool,
  importFile: func,
  importState: string,
  isImported: bool,
  setError: func,
  tooltipContainer: string
};

export default ImportIcon;
