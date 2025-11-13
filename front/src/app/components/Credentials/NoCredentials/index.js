import i18next from 'i18next';

import EmptyState from '#components/EmptyState';

function NoCredentials() {
  return (
    <EmptyState
      title={i18next.t('Credentials:noCredentials')}
      description={i18next.t('Credentials:connectToStart')}
    />
  );
}

export default NoCredentials;
