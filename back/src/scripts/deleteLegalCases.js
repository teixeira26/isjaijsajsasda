import { addDays } from '@Zerf-dev/utils';

import { logger } from '#logger';

import { createScript } from './script.js';

import DeletedLegalCase from '#models/deletedLegalCases.js';
import Workspace from '#models/workspaces.js';
import LegalCase from '#models/cases.js';
import { PjnAction } from '#models/pjn/pjnAction.js';
import Assignment from '#models/assignment.js';
import { PjnEvidence } from '#models/pjn/pjnEvidence/pjnEvidence.js';
import { PjnExpert } from '#models/pjn/pjnExpert.js';
import { PjnNote } from '#models/pjn/pjnNotes.js';
import { PjnParticipant } from '#models/pjn/pjnParticipant.js';
import { PjnProsecutor } from '#models/pjn/pjnProsecutors.js';
import Task from '#models/tasks.js';
import { composePromises, parallelSettledTasksWithLimit } from '#utils/promises.js';
import { deleteActionPdfFromS3 } from '#interactors/pjn/fileDetail.js';
import { getBucketUrl } from '#services/s3.js';
import { deleteWorkspaceFlow } from '#interactors/workspaces.js';
import { SUBSCRIPTION_STATES } from '#constants/subscriptions.js';

const PROMISE_PARALLEL_LIMIT = 3;
const DAYS_TO_EXPIRE_WORKSPACE = 15;

const workspacesThatDidNotDeleteCase = (workspaces, legalCase) =>
  workspaces?.filter(workspace => !legalCase.deletedFromWorkspaces.includes(workspace.id));

const caseExistsInOtherWorkspaces = (credentials, workspaceId, legalCaseId) =>
  composePromises([
    () =>
      Promise.all([
        Workspace.find({
          credentials: { $in: credentials.map(credential => credential.id) },
          _id: { $ne: workspaceId },
          isDeleted: false
        }),
        LegalCase.findById(legalCaseId)
      ]),
    ([workspacesWithSameCredentials, legalCase]) =>
      workspacesThatDidNotDeleteCase(workspacesWithSameCredentials, legalCase)?.length > 0
  ])();

const filterS3Files = pdfUrls => pdfUrls.filter(pdfUrl => pdfUrl.contains(getBucketUrl()));

const distinctActionPdfUrls = actions => [...new Set(filterS3Files(actions.map(action => action.pdfUrl)))];

const deleteLegalCaseAndRelations = legalCaseId =>
  composePromises([
    () => PjnAction.find({ pjnFile: legalCaseId, pdfUrl: { $exists: true } }),
    actionsWithPdf =>
      parallelSettledTasksWithLimit(
        distinctActionPdfUrls(actionsWithPdf).map(pdfUrl => () => deleteActionPdfFromS3(pdfUrl)),
        PROMISE_PARALLEL_LIMIT
      ),
    () =>
      Promise.all([
        LegalCase.findByIdAndDelete(legalCaseId),
        PjnAction.deleteMany({ pjnFile: legalCaseId }),
        Assignment.deleteMany({ legalCase: legalCaseId }),
        PjnEvidence.deleteMany({ pjnFile: legalCaseId }),
        PjnExpert.deleteMany({ pjnFile: legalCaseId }),
        PjnNote.deleteMany({ pjnFile: legalCaseId }),
        PjnParticipant.deleteMany({ pjnFile: legalCaseId }),
        PjnProsecutor.deleteMany({ pjnFile: legalCaseId }),
        Task.deleteMany({ legalCase: legalCaseId })
      ])
  ])();

const processLegalCaseDeletion = deletedCase =>
  composePromises([
    () => caseExistsInOtherWorkspaces(deletedCase.credentials, deletedCase.workspace, deletedCase.legalCase),
    existsInOtherWorkspaces =>
      existsInOtherWorkspaces ? Promise.resolve() : deleteLegalCaseAndRelations(deletedCase.legalCase),
    () => DeletedLegalCase.updateOne({ _id: deletedCase.id }, { hasBeenProcessed: true })
  ])();

const deleteExpiredWorkspaces = async () => {
  const expiredWorkspaces = await Workspace.find({
    isDeleted: false,
    subscriptionStatus: SUBSCRIPTION_STATES.FREE_TRIAL,
    freeTrialEndDate: { $lt: addDays(new Date(), -DAYS_TO_EXPIRE_WORKSPACE) }
    // Right now this is the only field that is being used to know if workspace is active or not
    // Next feature will include a new field for creating a subscription plan without MP
    // So this query will be updated to include the new field
  });
  logger.info(`Found ${expiredWorkspaces.length} workspaces to delete.`);
  await parallelSettledTasksWithLimit(
    expiredWorkspaces.map(workspace => () => deleteWorkspaceFlow(workspace)),
    PROMISE_PARALLEL_LIMIT
  );
  logger.info('All workspaces have been processed.');
};

const deleteLegalCases = async () => {
  await deleteExpiredWorkspaces();
  const deletedCases = await DeletedLegalCase.find({
    hasBeenProcessed: false
  });
  logger.info(`Found ${deletedCases.length} cases to delete.`);
  await parallelSettledTasksWithLimit(
    deletedCases.map(deletedCase => () => processLegalCaseDeletion(deletedCase)),
    PROMISE_PARALLEL_LIMIT
  );
  logger.info('All cases have been processed.');
};

createScript('delete legal cases from DB if needed', deleteLegalCases);
