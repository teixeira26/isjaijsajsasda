import i18next from 'i18next';

export const TABS_IDS = {
  MEMBERS: 'members',
  CREDENTIALS: 'credentials'
};

export const TABS = [
  {
    id: TABS_IDS.MEMBERS,
    label: i18next.t(`Workspace:${TABS_IDS.MEMBERS}`)
  },
  {
    id: TABS_IDS.CREDENTIALS,
    label: i18next.t(`Workspace:${TABS_IDS.CREDENTIALS}`)
  }
];

export const PAGE_SIZE = 7;

export const COLLECTIONS = {
  WORKSPACE: 'workspace'
};
