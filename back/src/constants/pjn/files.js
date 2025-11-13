/* eslint-disable id-length */
import { SECONDS } from '#constants/time.js';

export const PJN_FILE_STATUS = {
  OFFICE: 'EN DESPACHO',
  TURN: 'GIRO',
  LETTER: 'EN LETRA',
  VIEW: 'VISTA',
  LOAN: 'PRÉSTAMO',
  REMISSION: 'REMISIÓN',
  ARCHIVE: 'ARCHIVO'
};

export const PJN_FILE_STATES = {
  START: 'start',
  TEST: 'test',
  ALLEGATIONS: 'allegations',
  JUDGMENT: 'judgment',
  EXECUTION: 'execution'
};

export const PJN_FILE_PARTS = {
  PLAINTIFF: 'plaintiff',
  DEFENDANT: 'defendant',
  OTHER: 'other'
};

const buildPjnUrl = path => `http://scw.pjn.gov.ar/scw/${path}`;

export const PJN_FILES_PAGE = buildPjnUrl('consultaListaRelacionados.seam');
export const PJN_FAVORITE_FILES_PAGE = buildPjnUrl('consultaListaFavoritos.seam');
export const PJN_FILE_DETAILS_PAGE = buildPjnUrl('expediente.seam');
export const PJN_FILE_HISTORIC_ACTIONS_PAGE = buildPjnUrl('actuacionesHistoricas.seam');
export const PJN_PUBLIC_FILES_SEARCH_PAGE = buildPjnUrl('home.seam');

export const PJN_HOME_GOOGLE_CAPTCHA_KEY = process.env.GOOGLE_RECAPTCHA_SITE_KEY || '6LcTJ1kUAAAAAJT1Xqu3gzANPfCbQG0nke9O5b6K';

export const FILE_NUMBER_START_INDEX = 5;
export const FILE_JURISDICTION_START_INDEX = 1;
export const FILE_JURISDICTION_END_INDEX = 4;

// eslint-disable-next-line id-length
export const PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL = 20;
export const PJN_LIMIT_OF_PAGES_REQUESTED = 90;
export const PJN_WAIT_TIME_BETWEEN_PROMISES = 6 * SECONDS;
export const PJN_LIMIT_OF_PROMISE_RETRIES = 3;

export const PJN_PUSHER_IMPORT_EVENTS = {
  SCHEDULED: 'import-file-scheduled',
  START: 'import-file-start',
  END: 'import-file-end',
  ERROR: 'import-file-error'
};

export const PJN_FILE_IMPORT_PARTITIONS = 12;
export const PJN_FILE_IMPORT_JOB_NAME = 'importFiles';

export const PJN_LEAVE_NOTE_EVENT = 'pjn-leave-note';

export const PJN_PUSHER_PUBLIC_SEARCH_EVENT = 'search-public-file';

export const JURISDICTION_VALUES = {
  CSJ: '0',
  CIV: '1',
  CAF: '2',
  CCF: '3',
  CNE: '4',
  CSS: '5',
  CPE: '6',
  CNT: '7',
  CFP: '8',
  CCC: '9',
  COM: '10',
  CPF: '11',
  CPN: '12',
  FBB: '13',
  FCR: '14',
  FCB: '15',
  FCT: '16',
  FGR: '17',
  FLP: '18',
  FMP: '19',
  FMZ: '20',
  FPO: '21',
  FPA: '22',
  FRE: '23',
  FSA: '24',
  FRO: '25',
  FSM: '26',
  FTU: '27'
};

export const PJN_CASE_NUMBER_LENGTH = 6;

export const PJN_FIRST_REQUEST_NOT_DATA_TABLE_VALUES = 6;
export const PJN_FAVOURITE_FIRST_REQUEST_NOT_DATA_TABLE_VALUES = 5;

export const PJN_FOLLOWING_REQUESTS_NOT_DATA_TABLE_VALUES = 1;
export const PJN_REMOVE_LAST_ELEMENT_OF_TABLE_VALUES = -1;
