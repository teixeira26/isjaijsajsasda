import { lawyerUpdateSchema } from '#schemas/index.js';

export const ROLES = {
  OWNER: 'owner',
  LAWYER: 'lawyer',
  ADMIN: 'admin'
};

export const ROLE_VALUES = Object.values(ROLES);

export const ROLE_SCHEMAS = {
  [ROLES.LAWYER]: lawyerUpdateSchema,
  [ROLES.ADMIN]: lawyerUpdateSchema,
  [ROLES.OWNER]: lawyerUpdateSchema
};
