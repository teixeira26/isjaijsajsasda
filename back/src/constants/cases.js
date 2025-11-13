export const CASES_TYPES = {
  PJN_FILE: 'pjnFile'
};

export const IMPORT_STATES = {
  PENDING: 'pending',
  SCHEDULED: 'scheduled',
  LOADING: 'loading',
  IMPORTED: 'imported'
};

export const MAX_CASES_IMPORT_PER_MINUTE = process.env.MAX_CASES_TO_IMPORT_EVERY_MINUTE || 6;

export const CASE_SEARCH_RESULTS = {
  PUBLIC_AND_ADDED: 'publicAndAdded',
  PUBLIC: 'public',
  RELATED: 'related',
  HIDDEN: 'hidden',
  NOT_FOUND: 'notFound'
};
