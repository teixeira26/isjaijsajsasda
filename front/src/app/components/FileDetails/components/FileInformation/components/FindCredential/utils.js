import i18next from 'i18next';

import Credential from '../Credentials/Credential';

import { getCredentialItems } from '#components/Credentials/utils';

export const getSections = credentials => [
  {
    id: 'credentials',
    section: getCredentialItems(credentials || []),
    title: i18next.t('FileDetails:credentials'),
    emptyState: i18next.t('FileDetails:emptyCredentials'),
    SectionComponent: Credential
  }
];
