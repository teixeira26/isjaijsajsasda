/* eslint-disable id-length */
import { logger } from '#logger';

import { createNewFileNote, updateFileNote } from './fileNotes.js';
import { requestStartsByGettingPjnFilePage } from './files.js';

import {
  LEAVE_NOTE_RESPONSE_ERROR_MESSAGE_REGEX,
  LEAVE_NOTE_RESPONSE_MESSAGE_REGEX,
  LEAVE_NOTE_RESPONSE_URL_REGEX
} from '#regex/pjn/files.js';
import { leaveNoteRequest } from '#scrapers/pjn/pjn.js';
import { composePromises, parallelTasksWithLimit } from '#utils/promises.js';
import { getMatchedString, stringMatchesRegex } from '#utils/regex.js';
import { postWithSession } from '#utils/request.js';
import { getResponseElementsBySelector } from '#utils/scraping.js';
import { NOTES_SELECTOR } from '#selectors/pjn/fileNotes.js';
import { NOTE_ALREADY_LEFT, NOTE_LEFT_SUCCESSFULLY } from '#regex/pjn/notes.js';
import Workspace, { filterCredentials } from '#models/workspaces.js';
import { PJN_LEAVE_NOTE_EVENT, PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL } from '#constants/pjn/files.js';
import { triggerWorkspacePusherEvent } from '#services/pusher.js';
import Assignment from '#models/assignment.js';

const getLeaveNoteResponseUrl = client => response => {
  const url = getMatchedString(response.data, LEAVE_NOTE_RESPONSE_URL_REGEX);
  return postWithSession({ client, url: `http://scw.pjn.gov.ar${url}` });
};

const getLeaveNoteMessage = response => {
  const infoMessage = getMatchedString(response.data, LEAVE_NOTE_RESPONSE_MESSAGE_REGEX);
  const errorMessage = getMatchedString(response.data, LEAVE_NOTE_RESPONSE_ERROR_MESSAGE_REGEX);
  return infoMessage || errorMessage;
};

const logLeaveNoteResponseMessage = pjnFile => otherResponse => {
  const message = getLeaveNoteMessage(otherResponse);
  logger.info(message);
  return { message, pjnFile };
};

const noteLeftSuccessfully = response => {
  const message = getLeaveNoteMessage(response);
  return (
    stringMatchesRegex(message, NOTE_LEFT_SUCCESSFULLY) || stringMatchesRegex(message, NOTE_ALREADY_LEFT)
  );
};

const createNewPJNNote = pjnFile => async response => {
  if (noteLeftSuccessfully(response)) {
    const newNoteHtml = getResponseElementsBySelector(response, NOTES_SELECTOR)[0];
    const newNote = createNewFileNote(pjnFile)(newNoteHtml);

    await updateFileNote(pjnFile)(newNote);
  }

  return response;
};

const leaveNote = (client, pjnFile) => response =>
  composePromises([
    () => leaveNoteRequest({ client, response }),
    getLeaveNoteResponseUrl(client),
    createNewPJNNote(pjnFile),
    logLeaveNoteResponseMessage(pjnFile)
  ])();

const addFileToRetryAndReturnFailed = (pjnFile, workspace, credential) => async err => {
  logger.error(err);

  const assignment = await Assignment.findOne({
    legalCase: pjnFile.id,
    workspace: workspace.id
  });

  await Workspace.findByIdAndUpdate(workspace.id, {
    leaveNoteCasesToRetry: { $addToSet: { pjnFile: pjnFile.id, credential: credential.id } }
  });
  return Promise.resolve({
    message: 'failed',
    pjnFile: { ...pjnFile.toObject(), assignees: assignment.assignees.map(id => id.toString()) }
  });
};

const leaveNoteInPjnFileWithCredential = (pjnFile, credential, workspace) =>
  requestStartsByGettingPjnFilePage(client => [
    leaveNote(client, pjnFile),
    ({ message }) =>
      Assignment.findOne({
        legalCase: pjnFile.id,
        workspace: workspace.id
      }).then(assignment => ({
        message,
        credential: credential.id,
        pjnFile: { ...pjnFile.toObject(), assignees: assignment.assignees.map(id => id.toString()) }
      }))
  ])(pjnFile, {}, credential).catch(addFileToRetryAndReturnFailed(pjnFile, workspace, credential));

export const leaveNoteInPjnFileWithLogin = (pjnFile, credentials, workspace) =>
  parallelTasksWithLimit(
    credentials.map(credential => () => leaveNoteInPjnFileWithCredential(pjnFile, credential, workspace)),
    PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL
  );

export const leaveNoteInPjnFile = (workspace, isRetry) => pjnFile => () =>
  leaveNoteInPjnFileWithLogin(
    pjnFile,
    isRetry
      ? workspace.leaveNoteCasesToRetry.map(legalCase => ({
          id: legalCase.credential
        }))
      : filterCredentials(
          workspace,
          pjnFile.credentials.filter(credential => !credential.isPublic)
        ),
    workspace
  );

export const sendLeaveNotePusherNotification = (workspaceId, legalCaseId) =>
  triggerWorkspacePusherEvent({ id: workspaceId }, PJN_LEAVE_NOTE_EVENT, {
    pjnFile: legalCaseId
  });
