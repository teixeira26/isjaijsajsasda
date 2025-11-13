import i18next from 'i18next';

import EmptyState from '#components/EmptyState';

function NoMembers() {
  return (
    <EmptyState title={i18next.t('Workspace:noMembers')} description={i18next.t('Workspace:inviteToStart')} />
  );
}

export default NoMembers;
