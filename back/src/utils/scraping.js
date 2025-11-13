import fs from 'fs';
import path from 'path';

import { load as cheerioLoad } from 'cheerio';
import { hasChildren } from 'domutils';
import render from 'dom-serializer';

export const mapHeaderToCookies = cookies => cookies.map(cookie => cookie.split(';')[0]).join('; ');

export const getNewCookies = response => response.headers['set-cookie'];

export const getOldCookies = config => config.headers.Cookie;

export const getAllCookies = ({ response, config }) => {
  const newCookies = getNewCookies(response);
  const oldCookies = getOldCookies(config);
  return `${oldCookies}; ${mapHeaderToCookies(newCookies)}`;
};

const SEARCH_KEY = {
  TAG_NAME: 'tagName',
  NAME: 'name',
  ID: 'id',
  CLASS_NAME: 'className',
  SELECTOR: 'selector',
  SELECTOR_ALL: 'selectorAll'
};

const SEARCH_FUNCTION = {
  [SEARCH_KEY.TAG_NAME]: (document, key) => document(key).toArray(),
  [SEARCH_KEY.NAME]: (document, key) => document(`[name="${key}"]`).toArray(),
  [SEARCH_KEY.ID]: (document, key) => document(`[id="${key}"]`).toArray()[0],
  [SEARCH_KEY.CLASS_NAME]: (document, key) => document(`.${key}`).toArray(),
  [SEARCH_KEY.SELECTOR]: (document, key) => document(key).toArray()[0],
  [SEARCH_KEY.SELECTOR_ALL]: (document, key) => document(key).toArray()
};

const getResponseElementsByKey = searchKey => (response, key, data) => {
  if (!response || !response.data) {    
    return [];
  }

  const cheerio = data || cheerioLoad(response.data);
  const searchFn = SEARCH_FUNCTION[searchKey];

  if (!searchFn) {    
    return [];
  }

  const elements = searchFn(cheerio, key);
  
  return elements;
};

export const getResponseElementsByTagName = getResponseElementsByKey(SEARCH_KEY.TAG_NAME);
export const getResponseElementsByName = getResponseElementsByKey(SEARCH_KEY.NAME);
export const getResponseElementById = getResponseElementsByKey(SEARCH_KEY.ID);
export const getResponseElementsByClassName = getResponseElementsByKey(SEARCH_KEY.CLASS_NAME);
export const getResponseElementBySelector = getResponseElementsByKey(SEARCH_KEY.SELECTOR);
export const getResponseElementsBySelector = getResponseElementsByKey(SEARCH_KEY.SELECTOR_ALL);

export const getInnerHTML = (element = '') =>
  hasChildren(element) ? element.children.map(render).join('') : '';
