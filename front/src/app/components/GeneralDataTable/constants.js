import i18next from 'i18next';

import VinculatedFilesTable from '#components/VinculatedFilesTable';
import IntervenersTables from '#components/IntervenersTable';

const TABLES_IDS = {
  INTERVENERS: 'interveners',
  VINCULATED_FILES: 'vinculatedFiles'
};

export const TABLES = [
  {
    id: TABLES_IDS.INTERVENERS,
    Component: IntervenersTables,
    title: i18next.t(`GeneralDataTableTitles:${TABLES_IDS.INTERVENERS}`),
    titleClassName: 'font-barlow text-2xl font-bold uppercase'
  },
  {
    id: TABLES_IDS.VINCULATED_FILES,
    Component: VinculatedFilesTable,
    title: i18next.t(`GeneralDataTableTitles:${TABLES_IDS.VINCULATED_FILES}`),
    titleClassName: 'mb-9 mt-20 font-barlow text-2xl font-bold uppercase'
  }
];
