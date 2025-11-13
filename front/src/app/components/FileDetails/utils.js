import i18next from 'i18next';

import TaskSection from '../TaskSection';

import EvidenceSection from '#components/EvidenceSection';
import GeneralDataTables from '#components/GeneralDataTable';
import ActionTable from '#components/ActionTable';
import NoteTable from '#components/NoteTable';

import { TABS_ID } from './constants';

export const tabComponents = ({ actionId, setActionId, lastActionsUpdateDate, ...file }) => ({
  [TABS_ID.ACTIONS]: (
    <ActionTable
      actionId={actionId}
      setActionId={setActionId}
      lastActionsUpdateDate={lastActionsUpdateDate}
    />
  ),
  [TABS_ID.GENERAL_DATA]: <GeneralDataTables />,
  [TABS_ID.EVIDENCE]: <EvidenceSection />,
  [TABS_ID.NOTES]: <NoteTable />,
  [TABS_ID.TASKS]: <TaskSection {...file} />
});

export const tabItems = resource => [
  {
    id: TABS_ID.ACTIONS,
    label: i18next.t(`${resource}:${TABS_ID.ACTIONS}`)
  },
  {
    id: TABS_ID.GENERAL_DATA,
    label: i18next.t(`${resource}:${TABS_ID.GENERAL_DATA}`)
  },
  {
    id: TABS_ID.EVIDENCE,
    label: i18next.t(`${resource}:${TABS_ID.EVIDENCE}`)
  },
  {
    id: TABS_ID.NOTES,
    label: i18next.t(`${resource}:${TABS_ID.NOTES}`)
  },
  {
    id: TABS_ID.TASKS,
    label: i18next.t(`${resource}:${TABS_ID.TASKS}`)
  }
];
