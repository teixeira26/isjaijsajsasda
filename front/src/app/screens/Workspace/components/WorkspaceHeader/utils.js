import i18next from 'i18next';

import { ReactComponent as SettingsIcon } from '#assets/blue-settings.svg';
import { ReactComponent as AbandonIcon } from '#assets/abandon.svg';
import { isCollaborator } from '#models/workspace';

export const getRoleButton = (role, handleAbandon, handleConfigure) =>
  isCollaborator(role)
    ? {
        title: i18next.t('Workspace:abandonWorkspace'),
        icon: AbandonIcon,
        onClick: handleAbandon
      }
    : {
        title: i18next.t('Workspace:configureWorkspace'),
        icon: SettingsIcon,
        onClick: handleConfigure
      };
