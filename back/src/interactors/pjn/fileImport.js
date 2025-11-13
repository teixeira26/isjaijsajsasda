import { inspect } from 'util';

import { logger } from '#logger';

import { getImportedFileWithAssignmentAndLastActionPDF } from '#interactors/pjn/files.js';
import { PJN_PUSHER_IMPORT_EVENTS } from '#constants/pjn/files.js';
import LegalCase, { updateLegalCaseImportState } from '#models/cases.js';
import { composePromises } from '#utils/promises.js';
import { IMPORT_STATES } from '#constants/cases.js';
import User from '#models/users.js';
import { importPJNFile } from '#interactors/pjn/fileDetail.js';
import { triggerWorkspacePusherEvent } from '#services/pusher.js';
import Workspace, { filterCredentials } from '#models/workspaces.js';
import { createAssignment } from '#models/assignment.js';
import { mapAssignees } from '#mappers/workspace.js';

const catchImportError = (workspace, pjnFile) => err =>
  composePromises([
    () =>
      Promise.resolve(
        triggerWorkspacePusherEvent(workspace, PJN_PUSHER_IMPORT_EVENTS.ERROR, {
          pjnFile: pjnFile.id,
          fileNotFound: err.fileNotFound
        })
      ),
    () => updateLegalCaseImportState(pjnFile, IMPORT_STATES.PENDING),
    () =>
      Workspace.updateOne(
        { _id: workspace.id },
        { $pull: { pendingCases: pjnFile.id, importedCases: pjnFile.id } }
      ),
    () => logger.error(inspect(err, { showHidden: false, depth: null }))
  ])();

export const importFileJob = async ({ key, value }) => {
  const user = await User.findById(key);
  const workspace = await Workspace.findById(user?.workspace || key);
  const pjnFile = await LegalCase.findById(value);
  const appliedCredentials = filterCredentials(workspace, pjnFile.credentials);

  logger.info('importing pjnFile: ', pjnFile.id);

  return composePromises([
    () =>
      Promise.resolve(
        triggerWorkspacePusherEvent(workspace, PJN_PUSHER_IMPORT_EVENTS.START, { pjnFile: pjnFile.id })
      ),
    () => updateLegalCaseImportState(pjnFile, IMPORT_STATES.LOADING),
    () => importPJNFile(pjnFile, user, appliedCredentials),
    () =>
      Workspace.updateOne(
        { _id: workspace.id },
        {
          $pull: { pendingCases: pjnFile.id },
          $addToSet: { importedCases: pjnFile.id }
        }
      ),
    () => createAssignment(pjnFile, user, workspace),
    () => updateLegalCaseImportState(pjnFile, IMPORT_STATES.IMPORTED),
    () => Promise.resolve(getImportedFileWithAssignmentAndLastActionPDF(pjnFile, workspace)),
    fileWithPdfAndAssignment =>
      triggerWorkspacePusherEvent(workspace, PJN_PUSHER_IMPORT_EVENTS.END, {
        pjnFile: fileWithPdfAndAssignment.file.id,
        lastActionPdfUrl: fileWithPdfAndAssignment.lastActionPdfUrl,
        assignees: mapAssignees(fileWithPdfAndAssignment.assignment?.assignees || [])
      })
  ])().catch(catchImportError(workspace, pjnFile));
};
