import { addDays } from '@Zerf-dev/utils';

import { schema as Schema, mongoose } from '../db.js';

import { inviteIdSchema } from './inviteId.js';
import { leaveNoteCaseRetrySchema } from './leaveNoteCaseRetry.js';

import { SUBSCRIPTION_STATES } from '#constants/subscriptions.js';
import { currentDate } from '#utils/date/index.js';

export const workspaceSchema = new Schema(
  {
    name: { type: String, required: true },
    picture: String,
    owner: { type: Schema.Types.ObjectId, ref: 'User' },
    credentials: [{ type: Schema.Types.ObjectId, ref: 'Credential' }],
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    inviteIds: { type: [inviteIdSchema], default: [] },
    isDeleted: { type: Boolean, default: false },
    subscription: { type: Schema.Types.ObjectId, ref: 'Subscription' },
    subscriptionStatus: {
      type: String,
      enum: Object.values(SUBSCRIPTION_STATES),
      default: SUBSCRIPTION_STATES.FREE_TRIAL
    },
    freeTrialEndDate: { type: Date, default: () => addDays(currentDate(), 30) },
    pendingCases: { type: [Schema.Types.ObjectId], ref: 'LegalCase', default: [] },
    importedCases: { type: [Schema.Types.ObjectId], ref: 'LegalCase', default: [] },
    leaveNoteCases: { type: [Schema.Types.ObjectId], ref: 'LegalCase', default: [] },
    leaveNoteCasesToRetry: { type: [leaveNoteCaseRetrySchema], default: [] },
    publicCases: { type: [Schema.Types.ObjectId], ref: 'LegalCase', default: [] },
    maxCases: { type: Number, default: 100 }
  },
  { timestamps: true }
);

export const getInviteIdFromEmail = (workspace, userEmail) =>
  workspace.inviteIds.find(({ email }) => userEmail === email);

export const filterCredentials = (workspace, credentials) => {
  const workspaceCredentials = workspace.credentials.map(credId => credId?.toString());

  return credentials.filter(cred =>
    workspaceCredentials.includes((cred.id || cred._id)?.toString())
  );
};

export const getRelatedCredentials = (workspace, credentials) =>
  filterCredentials(workspace, credentials).filter(({ isPublic }) => !isPublic);

export const getPublicCredentials = (workspace, credentials) =>
  filterCredentials(workspace, credentials).filter(({ isPublic }) => isPublic);

export const allPublicCredentials = (workspace, credentials) =>
  filterCredentials(workspace, credentials).every(({ isPublic }) => isPublic);

const Workspace = mongoose.model('Workspace', workspaceSchema);

export default Workspace;
