import { schema as Schema, mongoose } from '../db.js';

import { getRelatedCredentialIds } from './casesCredential.js';
import User from './users.js';

import { PJN_FILE_PARTS, PJN_FILE_STATES } from '#constants/pjn/files.js';
import { composePromises } from '#utils/promises.js';
import { removeDuplicateIds } from '#helpers/mongo.js';
import { findOneEntityAndUpdate, idsAreEqual } from '#utils/mongoose.js';

const assignmentSchema = new Schema({
  legalCase: { type: Schema.Types.ObjectId, ref: 'LegalCase' },
  workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' },
  assignees: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
  fileState: { type: String, enum: Object.values(PJN_FILE_STATES) },
  part: { type: String, enum: Object.values(PJN_FILE_PARTS) }
});

const Assignment = mongoose.model('Assignment', assignmentSchema);

export const getAssignment = (legalCase, workspaceId) =>
  Assignment.findOne({ legalCase: legalCase.id, workspace: workspaceId }).populate(
    'assignees',
    'name surname picture'
  );

export const getAssignments = (user, workspace) =>
  Assignment.find({ workspace: workspace.id, assignees: user.id }).populate('legalCase');

export const createAssignment = (legalCase, user, workspace) =>
  composePromises([
    () =>
      User.find({
        workspace: workspace.id,
        credentials: { $in: getRelatedCredentialIds(legalCase.credentials) }
      }),
    relatedUsers =>
      findOneEntityAndUpdate(
        Assignment,
        { legalCase: legalCase.id, workspace: workspace.id },
        {
          legalCase: legalCase.id,
          workspace: workspace.id,
          assignees: removeDuplicateIds([...(user?.id ? [user.id] : []), ...relatedUsers.map(({ id }) => id)])
        }
      )
  ])();

export const includesAssignee = (assignment, assigneeId) =>
  assignment.assignees.some(id => idsAreEqual(id, assigneeId));

export default Assignment;
