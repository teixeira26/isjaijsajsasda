import { ROLES } from '../../src/constants/users.js';

export default {
  user: {
    name: 'gonza',
    surname: 'esc',
    email: 'hi@hi.com',
    picture: 'aPicture',
    role: {
      type: ROLES.LAWYER,
      roleFields: {
        emailsToNotify: [],
        cuit: '20-12345678-9',
        systemsCredentials: {
          pjn: {
            username: 'gonza',
            password: 'Z29uemE='
          }
        }
      }
    },
    active: true
  },
  updatedUser: {
    name: 'pablo',
    surname: 'rev'
  },
  adminUser: {
    name: 'admin',
    surname: 'admin',
    email: 'admin@admin.com',
    role: {
      type: ROLES.ADMIN
    }
  },
  ownerUser: {
    name: 'owner',
    surname: 'owner',
    email: 'owner@owner.com',
    role: {
      type: ROLES.OWNER
    }
  }
};
