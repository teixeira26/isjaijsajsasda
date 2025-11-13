import User from '../../src/models/users.js';
import userObj from '../mocks/user.js';

import { createMany } from './helpers.js';

const { user: defaultUser } = userObj;

export const createUser = (user = defaultUser) => new User(user).save();

export const createOtherUser = (user = defaultUser) => new User({ ...user, email: 'bye@bye.com' }).save();

export const createManyUsers = createMany(User, defaultUser);
