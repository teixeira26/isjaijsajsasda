export const EVIDENCE_STATUS = {
  CONTESTED: 'contested',
  COMPLETED: 'completed',
  FINALIZED: 'finalized',
  IN_PROCESS: 'inProcess',
  REITERATED: 'reiterated',
  ANSWERED: 'answered'
};

export const EVIDENCES_TYPE = {
  EXPERT: 'expert',
  INFORMATIVE: 'informative',
  DOCUMENTARY: 'documentary',
  TESTIMONY: 'testimony',
  OTHER: 'other'
};

export const EVIDENCE_TYPE_BY_PDF_ORDER = [
  EVIDENCES_TYPE.INFORMATIVE,
  EVIDENCES_TYPE.EXPERT,
  EVIDENCES_TYPE.DOCUMENTARY,
  EVIDENCES_TYPE.TESTIMONY,
  EVIDENCES_TYPE.OTHER
];

// eslint-disable-next-line id-length
export const PJN_EVIDENCE_GET_EXTRA_PDFS_URLS = {
  [EVIDENCES_TYPE.EXPERT]: evidence => ({
    value: evidence?.expertiseObjection,
    name: 'expertiseObjection'
  }),
  [EVIDENCES_TYPE.INFORMATIVE]: evidence => ({
    value: evidence?.bodyPdfUrl,
    name: 'bodyPdfUrl'
  }),
  [EVIDENCES_TYPE.DOCUMENTARY]: () => null,
  [EVIDENCES_TYPE.TESTIMONY]: evidence => ({
    value: evidence?.extraDocumentUrl,
    name: 'extraDocumentUrl'
  }),
  [EVIDENCES_TYPE.OTHER]: () => null
};

export const DEFAULT_HOUR_AND_MIN = { hour: -3, minute: 0 };
