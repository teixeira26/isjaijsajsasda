import i18next from 'i18next';

import MappingFormInput from '#components/MappingFormInput';

export const FIELDS = [
  {
    name: 'name',
    Component: MappingFormInput,
    label: i18next.t('WorkspaceConfiguration:workspaceName')
  }
];
