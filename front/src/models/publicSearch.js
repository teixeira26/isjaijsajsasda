import { CASE_SEARCH_RESULTS } from '#constants/legalCases';

const isStatus = status => value => value === status;

export const isPublic = isStatus(CASE_SEARCH_RESULTS.PUBLIC);
export const isPublicAndAdded = isStatus(CASE_SEARCH_RESULTS.PUBLIC_AND_ADDED);
export const isRelated = isStatus(CASE_SEARCH_RESULTS.RELATED);
export const isHidden = isStatus(CASE_SEARCH_RESULTS.HIDDEN);
export const isNotFound = isStatus(CASE_SEARCH_RESULTS.NOT_FOUND);

export const formatPublicYearInput = value => parseInt(value.slice(0, 4)).toString();
