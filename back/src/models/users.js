import { schema as Schema, mongoose } from '../db.js';

import ownerSchema from './owner.js';
import Workspace from './workspaces.js';
import { particularNotificationsConfigSchema } from './pjn/notifications/particularNotificationsConfigurations.js';

import { ROLES, ROLE_VALUES } from '#constants/users.js';
import {
  addDiscriminatorTo,
  createLookupAggregation,
  createMatchAggregation,
  createSchemaWithDiscriminator,
  createUnwindAggregation
} from '#utils/mongoose.js';
import adminSchema from '#models/admin.js';
import { emailSchema } from '#models/email.js';
import GoogleAuthSchema from '#models/google_auths.js';
import lawyerSchema from '#models/lawyer.js';
import { currentDate } from '#utils/date/index.js';
import { SUBSCRIPTION_STATES } from '#constants/subscriptions.js';

const userSchema = new Schema(
  {
    name: String,
    surname: String,
    email: emailSchema,
    phone: String,
    active: Boolean,
    googleAuthToken: GoogleAuthSchema,
    authWithGoogle: { type: Boolean, default: false },
    authWithMicrosoft: { type: Boolean, default: false },
    country: String,
    province: String,
    role: createSchemaWithDiscriminator(),
    picture: String,
    lastUpdateDate: Date,
    didOnboarding: { type: Boolean, default: false },
    mercadoPagoSubscription: { type: Schema.Types.ObjectId, ref: 'Subscription' },
    onFreeTrial: Boolean,
    freeTrialEndDate: Date,
    receiveNews: { type: Boolean, default: false },
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' },
    credentials: [{ type: Schema.Types.ObjectId, ref: 'Credential' }],
    lastLogin: Date,
    particularNotifications: [particularNotificationsConfigSchema],
    termsAndConditions: { type: String, default: 'notAccepted' }
  },
  { timestamps: true }
);

const addDiscriminatorToUserRole = addDiscriminatorTo(userSchema, 'role');
addDiscriminatorToUserRole(ROLES.LAWYER, 'roleFields', lawyerSchema);
addDiscriminatorToUserRole(ROLES.ADMIN, 'roleFields', adminSchema);
addDiscriminatorToUserRole(ROLES.OWNER, 'roleFields', ownerSchema);

export const createActiveUsersAggregation = () => [
  createLookupAggregation(Workspace, 'workspace', '_id', 'workspaceObj'),
  createUnwindAggregation('$workspaceObj', true),
  createMatchAggregation({
    didOnboarding: true,
    'workspaceObj.isDeleted': false,
    $or: [
      {
        'workspaceObj.subscriptionStatus': {
          $in: [SUBSCRIPTION_STATES.AUTHORIZED, SUBSCRIPTION_STATES.PENDING]
        }
      },
      {
        'workspaceObj.subscriptionStatus': {
          $in: [SUBSCRIPTION_STATES.FREE_TRIAL, SUBSCRIPTION_STATES.CANCELLED]
        },
        'workspaceObj.freeTrialEndDate': { $gt: currentDate() }
      }
    ]
  })
];

export const getFullName = user => `${user.name} ${user.surname}`;
export const getRoleValue = role => ROLE_VALUES.indexOf(role);
export const isRoleTypeUser = role => user => user?.role?.type === role;
export const isOwnerUser = isRoleTypeUser(ROLES.OWNER);
export const isAdminUser = isRoleTypeUser(ROLES.ADMIN);
export const isLawyerUser = isRoleTypeUser(ROLES.LAWYER);
export const isOwnerOrAdminUser = user => isOwnerUser(user) || isAdminUser(user);

export const hasNewRole = (oldUser, newUser) => newUser?.role?.type !== oldUser?.role?.type;

const User = mongoose.model('User', userSchema);

export default User;
