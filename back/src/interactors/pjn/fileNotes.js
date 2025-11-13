import { arrayOfIndexes, lastItemArray } from '@Zerf-dev/utils';
import { load as cheerioLoad } from 'cheerio';

import { getViewState } from './pjn.js';

import { PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL } from '#constants/pjn/files.js';
import LegalCase from '#models/cases.js';
import { PjnNote } from '#models/pjn/pjnNotes.js';
import { FILE_NOTES_FIELDS_REGEX, FILE_NOTE_HOUR_REGEX } from '#regex/pjn/fileNotes.js';
import { getFileNotesByPageRequest } from '#scrapers/pjn/fileNotes.js';
import {
  NOTES_SELECTOR,
  NOTES_TABLE_ID_SELECTOR,
  NOTES_PAGE_NUMBER_SELECTOR
} from '#selectors/pjn/fileNotes.js';
import { isEmpty } from '#utils/array/index.js';
import { isAfterOrSameDate } from '#utils/date/index.js';
import { findOneEntityAndInsertIfNotExists } from '#utils/mongoose.js';
import { delay, parallelTasksWithLimit } from '#utils/promises.js';
import { getAllMatchedStrings } from '#utils/regex.js';
import {
  getInnerHTML,
  getResponseElementBySelector,
  getResponseElementsBySelector
} from '#utils/scraping.js';
import { SECONDS } from '#constants/time.js';

export const createNewFileNote = pjnFile => note => {
  const innerHtml = getInnerHTML(note);
  const [date, intervener, detail] = getAllMatchedStrings(innerHtml, FILE_NOTES_FIELDS_REGEX);
  const [, hours, minutes] = detail.match(FILE_NOTE_HOUR_REGEX);
  const [day, month, year] = date.split('/');
  const dateObject = date && new Date(year, month - 1, day, hours, minutes);
  return new PjnNote({ date: dateObject, intervener, detail, pjnFile: pjnFile.id });
};

const getMappedNotes = (notes, pjnFile) => [...notes].map(createNewFileNote(pjnFile));

const getPJNFileNotesFirstPageInfo = (response, pjnFile) => {
  const data = cheerioLoad(response.data);
  const notes = getResponseElementsBySelector(response, NOTES_SELECTOR, data);
  const viewState = getViewState(response, data);
  const mappedNotes = getMappedNotes(notes, pjnFile);
  const tableId = getResponseElementBySelector(response, NOTES_TABLE_ID_SELECTOR, data)?.attribs?.id;
  const tableIdParts = tableId?.split(':0:');
  const numberOfPages = parseInt(
    getInnerHTML(getResponseElementBySelector(response, NOTES_PAGE_NUMBER_SELECTOR, data))
  );
  return {
    viewState,
    mappedNotes,
    firstPartOfTableId: tableIdParts?.[0],
    secondPartOfTableId: tableIdParts?.[1],
    numberOfPages,
    tableNotFound: !tableId
  };
};

const mapNotes = pjnFile => response => {
  const notes = getResponseElementsBySelector(response, NOTES_SELECTOR);
  return getMappedNotes(notes, pjnFile);
};

const getMappedNotesOfThePage =
  ({ viewState, firstPartOfTableId, secondPartOfTableId, pjnFile, client }) =>
  pageNumber =>
  async () => {
    const tableId = `${firstPartOfTableId}:${pageNumber}:${secondPartOfTableId}`;
    await delay(2 * SECONDS);
    return getFileNotesByPageRequest({ client, viewState, tableId }).then(mapNotes(pjnFile));
  };

const getAllPJNNotesExceptFirstPage = ({
  viewState,
  firstPartOfTableId,
  secondPartOfTableId,
  numberOfPages,
  pjnFile,
  client
}) =>
  parallelTasksWithLimit(
    arrayOfIndexes(numberOfPages).slice(1).map(
      getMappedNotesOfThePage({
        viewState,
        firstPartOfTableId,
        secondPartOfTableId,
        pjnFile,
        client
      })
    ),
    PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL
  );

const hasOneOrNoPages = numberOfPages => numberOfPages === 1 || isNaN(numberOfPages);

const hasAtLeastOneNote = notes => !isEmpty(notes);

const updateLastNote = (pjnFile, lastNoteDate) =>
  LegalCase.findByIdAndUpdate(
    pjnFile.id,
    { $set: { 'caseType.typeFields.lastNote': lastNoteDate } },
    { runValidators: true, strict: false }
  );

export const getAllPJNFileNotes = (client, pjnFile) => async response => {
  const { viewState, mappedNotes, firstPartOfTableId, secondPartOfTableId, numberOfPages, tableNotFound } =
    getPJNFileNotesFirstPageInfo(response, pjnFile);

  if (hasAtLeastOneNote(mappedNotes)) {
    await updateLastNote(pjnFile, mappedNotes[0].date);
  }

  return hasOneOrNoPages(numberOfPages) || tableNotFound
    ? mappedNotes
    : getAllPJNNotesExceptFirstPage({
        viewState,
        firstPartOfTableId,
        secondPartOfTableId,
        numberOfPages,
        pjnFile,
        client
      }).then(notes => [...mappedNotes, ...notes.flat()]);
};

const getNewFileNotesForNextPages = async ({
  viewState,
  firstPartOfTableId,
  secondPartOfTableId,
  numberOfPages,
  pjnFile,
  lastNote,
  client,
  mappedNotes,
  nextPage
}) => {
  if (nextPage <= numberOfPages && isAfterOrSameDate(lastItemArray(mappedNotes).date, lastNote)) {
    const currentPageNotes = await getMappedNotesOfThePage({
      viewState,
      firstPartOfTableId,
      secondPartOfTableId,
      pjnFile,
      client
    })(nextPage)();

    const nextNotes = await getNewFileNotesForNextPages({
      viewState,
      firstPartOfTableId,
      secondPartOfTableId,
      numberOfPages,
      pjnFile,
      client,
      lastNote,
      mappedNotes: currentPageNotes,
      nextPage: nextPage + 1
    });

    return [...currentPageNotes, ...nextNotes];
  }

  return [];
};

const updateLastNoteAndReturnNotes = async (pjnFile, mappedNotes) => {
  if (hasAtLeastOneNote(mappedNotes)) {
    await updateLastNote(pjnFile, mappedNotes[0].date);
  }

  return mappedNotes;
};

export const getNewFileNotes = (client, pjnFile, response) => {
  const { viewState, mappedNotes, firstPartOfTableId, secondPartOfTableId, numberOfPages } =
    getPJNFileNotesFirstPageInfo(response, pjnFile);

  return hasOneOrNoPages(numberOfPages)
    ? updateLastNoteAndReturnNotes(pjnFile, mappedNotes)
    : getNewFileNotesForNextPages({
        viewState,
        firstPartOfTableId,
        secondPartOfTableId,
        numberOfPages,
        pjnFile,
        lastNote: pjnFile.caseType.typeFields.lastNote || null,
        client,
        mappedNotes,
        nextPage: 1
      }).then(async followingNotes => {
        await updateLastNote(pjnFile, mappedNotes[0].date);
        return [...mappedNotes, ...followingNotes];
      });
};

export const updateFileNote = pjnFile => note =>
  findOneEntityAndInsertIfNotExists(
    PjnNote,
    {
      date: note.date,
      intervener: note.intervener,
      detail: note.detail,
      pjnFile: pjnFile.id
    },
    // eslint-disable-next-line no-underscore-dangle
    { ...note._doc }
  );
