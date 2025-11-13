import i18next from 'i18next';

import { ROLES } from '#constants/users';
import { capitalizeFirstLetter } from '#utils/string';
import { INVITATION_STATUS } from '#models/workspace';

export const HEADER_IDS = {
  ROLE: 'role',
  NAME: 'name',
  EMAIL: 'email',
  CONNECTION: 'connection',
  EDIT: 'edit',
  DELETE: 'delete'
};
export const HEADERS = [
  { id: HEADER_IDS.ROLE, label: i18next.t(`Workspace:${HEADER_IDS.ROLE}`), field: 'role.type' },
  { id: HEADER_IDS.NAME, label: i18next.t(`Workspace:${HEADER_IDS.NAME}`), field: 'name' },
  { id: HEADER_IDS.EMAIL, label: i18next.t(`Workspace:${HEADER_IDS.EMAIL}`) },
  {
    id: HEADER_IDS.CONNECTION,
    label: i18next.t(`Workspace:${HEADER_IDS.CONNECTION}`)
  },
  { id: HEADER_IDS.EDIT },
  { id: HEADER_IDS.DELETE }
].map(header => ({
  ...header,
  labelClassName: 'font-barlow'
}));

export const SEARCH_GROUP = {
  placeholder: i18next.t('Workspace:searchBar'),
  values: [
    {
      field: 'name'
    }
  ]
};

export const COLORS = {
  [ROLES.OWNER]: 'bg-aqua-100',
  [ROLES.LAWYER]: 'bg-neutral-300',
  [ROLES.ADMIN]: 'bg-violet-100'
};

const { PENDING, EXPIRED } = INVITATION_STATUS;

export const INVITATION_COLORS = {
  [PENDING]: 'bg-aqua-100',
  [EXPIRED]: 'bg-danger-100'
};

export const NAME_PENDING = capitalizeFirstLetter(i18next.t(`Workspace:${PENDING}`));
