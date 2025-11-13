import i18next from 'i18next';

import {
  INTERVENER_TABLES_IDS,
  PAGE_SIZE,
  EXPERTS_SEARCH_GROUP,
  PARTICIPANTS_SEARCH_GROUP,
  PROSECUTORS_SEARCH_GROUP,
  PARTS_TABLE_PAGE_SIZE,
  INTERVENER_TABLES_NAMES
} from './constants';
import {
  HEADERS as EXPERTS_TABLE_HEADERS,
  HEADER_IDS as EXPERTS_HEADER_IDS
} from './components/ExpertsTable/constants';
import {
  HEADERS as PARTS_TABLE_HEADERS,
  HEADER_IDS as PARTS_HEADER_IDS
} from './components/PartsTable/constants';
import { HEADERS as PROSECUTORS_TABLE_HEADERS } from './components/ProcesutorsTable/constants';
import ExpertsTableRow from './components/ExpertsTable/ExpertsTableRow';
import PartsTableRow from './components/PartsTable/PartsTableRow';
import ProsecutorsTableRow from './components/ProcesutorsTable/ProsecutorsTableRow';
import styles from './styles.module.scss';

export const getHeaders = (headerIds, firstHeaders) =>
  [
    ...firstHeaders,
    {
      id: headerIds.NAME,
      label: i18next.t(`IntervenersTableHeaders:${headerIds.NAME}`)
    },
    {
      id: headerIds.EMAIL,
      label: i18next.t(`IntervenersTableHeaders:${headerIds.EMAIL}`)
    },
    {
      id: headerIds.CONTACT,
      label: i18next.t(`IntervenersTableHeaders:${headerIds.CONTACT}`)
    },
    { id: headerIds.EDIT }
  ].map(item => ({ ...item, className: '!pl-6' }));

export const getIntervenersTables = ({
  experts,
  getExperts,
  participants,
  getParticipants,
  prosecutors,
  getProsecutors,
  searchValue
}) => [
  {
    id: INTERVENER_TABLES_IDS.PARTS,
    title: i18next.t(`IntervenersTableTitles:${INTERVENER_TABLES_IDS.PARTS}`),
    name: INTERVENER_TABLES_NAMES.PARTS,
    headValues: getHeaders(PARTS_HEADER_IDS, PARTS_TABLE_HEADERS),
    files: participants,
    Row: PartsTableRow,
    tableRowClassName: styles.intervenersRow,
    getFiles: getParticipants,
    pageSize: PARTS_TABLE_PAGE_SIZE,
    searchGroup: PARTICIPANTS_SEARCH_GROUP,
    searchValue,
    bodyClassName: styles.tableBody
  },
  {
    id: INTERVENER_TABLES_IDS.EXPERTS,
    title: i18next.t(`IntervenersTableTitles:${INTERVENER_TABLES_IDS.EXPERTS}`),
    name: INTERVENER_TABLES_NAMES.EXPERTS,
    headValues: getHeaders(EXPERTS_HEADER_IDS, EXPERTS_TABLE_HEADERS),
    files: experts,
    Row: ExpertsTableRow,
    tableRowClassName: styles.intervenersRow,
    getFiles: getExperts,
    pageSize: PAGE_SIZE,
    searchGroup: EXPERTS_SEARCH_GROUP,
    searchValue,
    bodyClassName: styles.tableBody
  },
  {
    id: INTERVENER_TABLES_IDS.PROSECUTORS,
    title: i18next.t(`IntervenersTableTitles:${INTERVENER_TABLES_IDS.PROSECUTORS}`),
    name: INTERVENER_TABLES_NAMES.PROSECUTORS,
    headValues: PROSECUTORS_TABLE_HEADERS,
    files: prosecutors,
    Row: ProsecutorsTableRow,
    tableRowClassName: styles.prosecutorsRow,
    getFiles: getProsecutors,
    pageSize: PAGE_SIZE,
    searchGroup: PROSECUTORS_SEARCH_GROUP,
    searchValue,
    bodyClassName: styles.tableBody
  }
];
