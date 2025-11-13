/* eslint-disable max-lines */
import '../../../mocks/index.js';
import '../../../mocks/mailchimp.js';

import User from '../../../../src/models/users.js';
import { publicRequest, authRequest, generateToken } from '../../../helpers/request.js';
import userObj from '../../../mocks/user.js';
import workspaceObj from '../../../mocks/workspace.js';
import { createUser, createManyUsers } from '../../../factories/users.js';
import { ROLES } from '../../../../src/constants/users.js';
import { prepareTests } from '../../../helpers/tests.js';
import { createWorkspace } from '../../../factories/workspaces.js';

const { user, updatedUser, adminUser, ownerUser } = userObj;
const { workspace: defaultWorkspace } = workspaceObj;

let adminToken = '';
let token = '';
let workspace = null;

const generateNewTokens = async () => {
  token = await generateToken();
  adminToken = await generateToken(adminUser.email, adminUser);
  const savedUser = await User.findOne({ email: user.email });
  workspace = await createWorkspace(defaultWorkspace, savedUser);
  await User.updateMany(
    { email: { $in: [user.email, adminUser.email] } },
    { $set: { workspace: workspace.id } }
  );
};

describe('users controller', () => {
  prepareTests('ubuntuTestingUsersDB', generateNewTokens, generateNewTokens);
  describe('create user', () => {
    test('It should have a successful response', async () => {
      const newUser = { ...user, email: 'hey@hi.com' };
      const response = await publicRequest('post', '/users', newUser);
      expect(response.statusCode).toBe(200);
      const userInDb = await User.findOne({ email: response.body.email });
      expect(userInDb.email).toEqual('hey@hi.com');
    });
    test('It fail because name is not present', async () => {
      const userWithoutField = { ...user };
      delete userWithoutField.name;
      const response = await publicRequest('post', '/users', userWithoutField);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0032');
      expect(response.body[0].message).toBe('name must be present and should be a string');
    });
    test('It fail because surname is not present', async () => {
      const userWithoutField = { ...user };
      delete userWithoutField.surname;
      const response = await publicRequest('post', '/users', userWithoutField);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0033');
      expect(response.body[0].message).toBe('surname must be present and should be a string');
    });
    test('It fail because email is not present', async () => {
      const userWithoutField = { ...user };
      delete userWithoutField.email;
      const response = await publicRequest('post', '/users', userWithoutField);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0034');
      expect(response.body[0].message).toBe('email must be present and should be valid');
    });
    test('It fail because email is not valid', async () => {
      const userWithoutField = { ...user };
      userWithoutField.email = 'FAKE_VALUE';
      const response = await publicRequest('post', '/users', userWithoutField);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0034');
      expect(response.body[0].message).toBe('email must be present and should be valid');
    });
    test('It fail because name is not valid', async () => {
      const userWithoutField = { ...user };
      userWithoutField.name = 8;
      const response = await publicRequest('post', '/users', userWithoutField);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0032');
      expect(response.body[0].message).toBe('name must be present and should be a string');
    });
    test('It fail because surname is not valid', async () => {
      const userWithoutField = { ...user };
      userWithoutField.surname = 8;
      const response = await publicRequest('post', '/users', userWithoutField);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0033');
      expect(response.body[0].message).toBe('surname must be present and should be a string');
    });
    test('It fail because user already exists', async () => {
      await createUser(user);
      const response = await publicRequest('post', '/users', user);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1031');
      expect(response.body[0].message).toBe('The user with email hi@hi.com already exists');
    });
  });
  describe('get user', () => {
    test('it should get the user correctly', async () => {
      await createUser();
      token = await generateToken();
      const response = await authRequest(token, 'get', '/me');
      expect(response.statusCode).toBe(200);
      expect(response.body.email).toEqual(user.email);
      expect(response.body.name).toEqual(user.name);
      expect(response.body.surname).toEqual(user.surname);
      expect(response.body.role.type).toEqual(user.role.type);
    });
    test('it should get the user correctly as admin', async () => {
      const response = await authRequest(adminToken, 'get', '/me');
      expect(response.statusCode).toBe(200);
      expect(response.body.email).toEqual(adminUser.email);
      expect(response.body.name).toEqual(adminUser.name);
      expect(response.body.surname).toEqual(adminUser.surname);
      expect(response.body.role.type).toEqual('admin');
    });
  });
  describe('get user by id', () => {
    test('it should get the user correctly', async () => {
      const { id } = await createUser();
      const response = await authRequest(token, 'get', `/users/${id}`);
      expect(response.statusCode).toBe(200);
      expect(response.body.user.email).toEqual(user.email);
      expect(response.body.user.name).toEqual(user.name);
      expect(response.body.user.surname).toEqual(user.surname);
      expect(response.body.user.role.type).toEqual(user.role.type);
    });
    test('it should get the user correctly as admin', async () => {
      const { id } = await createUser();
      const response = await authRequest(adminToken, 'get', `/users/${id}`);
      expect(response.statusCode).toBe(200);
      expect(response.body.user.email).toEqual(user.email);
      expect(response.body.user.name).toEqual(user.name);
      expect(response.body.user.surname).toEqual(user.surname);
      expect(response.body.user.role.type).toEqual(user.role.type);
    });
    test('It should fail because the id does not exist', async () => {
      const response = await authRequest(token, 'get', '/users/41224d776a326fb40f000001');
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1040');
      expect(response.body[0].message).toEqual('The user with id 41224d776a326fb40f000001 was not found');
    });
    test('It should fail because the id is invalid', async () => {
      const response = await authRequest(token, 'get', '/users/asd');
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1038');
      expect(response.body[0].message).toEqual('Invalid id asd');
    });
  });
  describe('get users', () => {
    test('It should get the users correctly', async () => {
      await createUser();
      const response = await authRequest(token, 'get', '/users');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(3);
      expect(response.body[0]).toHaveProperty('id');
    });
    test('It should get the users correctly as admin', async () => {
      await createUser();
      const response = await authRequest(adminToken, 'get', '/users');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(3);
      expect(response.body[0]).toHaveProperty('id');
    });
    test('It should get the users with limit', async () => {
      await createManyUsers(5);
      const response = await authRequest(token, 'get', '/users?[users][limit]=2');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(2);
    });
    test('It should bring the correct number of users', async () => {
      await createManyUsers(5);
      const response = await authRequest(token, 'get', '/users');
      expect(response.statusCode).toBe(200);
      // 5 + 2 created in before each
      expect(response.body.length).toBe(7);
    });
    test('It should bring the correct user filtered by name', async () => {
      await createManyUsers(5);
      const name = 'MY_USER';
      await createUser({ ...user, name });
      const response = await authRequest(token, 'get', '/users?users[filter][name]=MY_USER');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(1);
      expect(response.body[0].name).toBe(name);
    });
    test('It should bring the correct users filtered by surname', async () => {
      await createManyUsers(10);
      const surname = 'gonza';
      await Promise.all(new Array(5).fill(0).map(() => createUser({ ...user, surname })));
      const response = await authRequest(token, 'get', '/users?users[filter][surname]=gonza');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(5);
      expect(response.body[0].surname).toBe(surname);
    });
    test('It should bring the correct users filtered by email', async () => {
      await createManyUsers(25);
      const email = 'asd@asd.com';
      await Promise.all(new Array(8).fill(0).map(() => createUser({ ...user, email })));
      const response = await authRequest(token, 'get', '/users?users[filter][email]=asd@asd.com');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(8);
      expect(response.body[0].email).toBe(email);
    });
    test('It should bring the correct users filtered by user role', async () => {
      await createManyUsers(12);
      const role = 'other';
      await Promise.all(new Array(2).fill(0).map(() => createUser({ ...user, role: { type: role } })));
      const response = await authRequest(token, 'get', '/users?users[filter][role][type]=other');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(2);
      expect(response.body[0].role.type).toBe(role);
    });
    test('It should bring the correct users ordered by user name asc', async () => {
      await createManyUsers(2);
      await Promise.all([
        createUser({ ...user, name: 'aaaa' }),
        createUser({ ...user, name: 'aa' }),
        createUser({ ...user, name: 'a' })
      ]);
      const response = await authRequest(token, 'get', '/users?users[sort][name]=asc');
      expect(response.statusCode).toBe(200);
      expect(response.body[0].name).toBe('a');
      expect(response.body[1].name).toBe('aa');
      expect(response.body[2].name).toBe('aaaa');
    });
    test('It should bring the correct users ordered by user type desc', async () => {
      await createManyUsers(1);
      await Promise.all([
        createUser({ ...user, name: 'm' }),
        createUser({ ...user, name: 'z' }),
        createUser({ ...user, name: 'x' })
      ]);
      const response = await authRequest(token, 'get', '/users?users[sort][name]=desc');
      expect(response.statusCode).toBe(200);
      expect(response.body[0].name).toBe('z');
      expect(response.body[1].name).toBe('x');
      expect(response.body[2].name).toBe('m');
    });
    test('It should bring the correct users filtered by any value if string', async () => {
      await createManyUsers(4);
      await Promise.all([
        createUser({ ...user, name: 'ANY' }),
        createUser({ ...user, surname: 'AnY' }),
        createUser({ ...user, role: { type: 'any' } })
      ]);
      const response = await authRequest(token, 'get', '/users?users[filter][any]=any');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(3);
    });
    test('It should bring the correct users filtered by any value with Ilike', async () => {
      await createManyUsers(2);
      await createUser({ ...user, name: 'ASDFGH' });
      const response = await authRequest(token, 'get', '/users?users[filter][any]=fgh');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(1);
      expect(response.body[0].name).toBe('ASDFGH');
    });
    test('It should bring the correct users filtered by date with greater and lower', async () => {
      await createManyUsers(3);
      await Promise.all([
        createUser({ ...user, createdAt: '2019-03-16T01:34:04.647Z' }),
        createUser({ ...user, createdAt: '2019-03-17T01:34:04.647Z' })
      ]);
      const response = await authRequest(
        token,
        'get',
        '/users?users[filter][createdAt][gte]=2019-03-15&users[filter][createdAt][lt]=2019-03-18'
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(2);
      expect(response.body[0].createdAt).toBe('2019-03-17T01:34:04.647Z');
      expect(response.body[1].createdAt).toBe('2019-03-16T01:34:04.647Z');
    });
  });
  describe('update user by id', () => {
    test('It should update the user correctly', async () => {
      const { id } = await createUser({ ...user, workspace: workspace.id });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, { ...updatedUser });
      expect(response.statusCode).toBe(201);
      const dbUser = await User.findById(id);
      Object.keys(updatedUser).forEach(field => {
        expect(dbUser[field]).toEqual(updatedUser[field]);
      });
    });
    test("It should update user's emailsToNotify correctly", async () => {
      const { id } = await createUser({ ...updatedUser, workspace: workspace.id });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, {
        ...updatedUser,
        role: {
          roleFields: {
            emailsToNotify: [
              'a@zerf.com.ar',
              'b@zerf.com.ar',
              'c@zerf.com.ar',
              'd@zerf.com.ar',
              'e@zerf.com.ar'
            ]
          }
        }
      });
      expect(response.statusCode).toBe(201);
      const dbUser = await User.findById(id);
      Object.keys(updatedUser).forEach(field => {
        expect(dbUser[field]).toEqual(updatedUser[field]);
      });
    });
    test('It should update the user correctly with only one field', async () => {
      const { id } = await createUser({ ...user, workspace: workspace.id });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, { name: 'ANOTHER' });
      expect(response.statusCode).toBe(201);
      const dbUser = await User.findById(id);
      expect(dbUser.name).toEqual('ANOTHER');
    });
    test('It should fail because the id does not exist', async () => {
      const response = await authRequest(adminToken, 'put', '/admin/users/41224d776a326fb40f000001', {
        surname: 'ANOTHER'
      });
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1035');
      expect(response.body[0].message).toEqual('The user with id 41224d776a326fb40f000001 was not found');
    });
    test('It should fail because the id is invalid', async () => {
      const response = await authRequest(adminToken, 'put', '/admin/users/asd', { surname: 'ANOTHER' });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1038');
      expect(response.body[0].message).toEqual('Invalid id asd');
    });
    test('It should fail because body has invalid keys', async () => {
      const { id } = await createUser({ ...user, workspace: workspace.id });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, { invalidKey: 'invalid' });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1035');
      expect(response.body[0].message).toEqual('There are invalid fields in body');
    });
    test('It should fail because body has invalid keys: email', async () => {
      const { id } = await createUser({ ...user, workspace: workspace.id });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, {
        email: 'invalid@fake.com'
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1035');
      expect(response.body[0].message).toEqual('There are invalid fields in body: email cannot be updated');
    });
    test('It should fail if the user is not admin', async () => {
      const { id } = await createUser({ ...user, workspace: workspace.id });
      const response = await authRequest(token, 'put', `/admin/users/${id}`, { role: { type: ROLES.ADMIN } });
      expect(response.statusCode).toBe(403);
      expect(response.body[0].internal_code).toBe('2005');
      expect(response.body[0].message).toEqual(`User '${user.email}' has not supported role`);
    });
    test('It should fail if the admin does not belong to a workspace', async () => {
      const { id } = await createUser({ ...user, workspace: workspace.id });
      await User.findOneAndUpdate({ email: adminUser.email }, { workspace: null });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, {
        role: { type: ROLES.ADMIN }
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1099');
      expect(response.body[0].message).toEqual('No workspace found for current user');
    });
    test('It should fail if the admin belongs to a workspace that is not the same as the user', async () => {
      const { id } = await createUser({ ...user, workspace: '6480b0e1196cea34786ac4b1' });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, {
        role: { type: ROLES.ADMIN }
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1035');
      expect(response.body[0].message).toEqual('Only users of the same workspace can be updated');
    });
    test('It should fail if trying to update owner user', async () => {
      const { id } = await createUser({ ...ownerUser, workspace: workspace.id });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, {
        role: { type: ROLES.ADMIN }
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1035');
      expect(response.body[0].message).toEqual('Only the owner can update the owner role');
    });
    test('It should fail if owner wants to update owner role', async () => {
      const { id } = await User.findOne({ 'role.type': ROLES.ADMIN });
      await User.findOneAndUpdate({ email: adminUser.email }, { role: { type: ROLES.OWNER } });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, {
        role: { type: ROLES.ADMIN }
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1035');
      expect(response.body[0].message).toEqual('User cannot update its own role');
    });
    test('It should pass if the owner wants to update anything else', async () => {
      const { id } = await User.findOne({ 'role.type': ROLES.ADMIN });
      await User.findOneAndUpdate({ email: adminUser.email }, { role: { type: ROLES.OWNER } });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, {
        name: 'ANOTHER'
      });

      const dbUser = await User.findById(id);
      expect(response.statusCode).toBe(201);
      expect(dbUser.name).toEqual('ANOTHER');
    });
    test('It should fail if the admin wants to assign owner role', async () => {
      const { id } = await createUser({ ...user, workspace: workspace.id });
      const response = await authRequest(adminToken, 'put', `/admin/users/${id}`, {
        role: { type: ROLES.OWNER }
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1035');
      expect(response.body[0].message).toEqual('Owner role cannot be asigned, it must be transfered');
    });
  });
  describe('update user', () => {
    test('It should update the user correctly', async () => {
      const response = await authRequest(token, 'put', '/me', { ...updatedUser });
      expect(response.statusCode).toBe(201);
      const dbUser = await User.findOne({ 'role.type': ROLES.LAWYER });
      Object.keys(updatedUser).forEach(field => {
        expect(dbUser[field]).toEqual(updatedUser[field]);
      });
    });
    test("It should update user's emailsToNotify correctly", async () => {
      const response = await authRequest(token, 'put', '/me', {
        ...updatedUser,
        role: {
          roleFields: {
            emailsToNotify: [
              'a@zerf.com.ar',
              'b@zerf.com.ar',
              'c@zerf.com.ar',
              'd@zerf.com.ar',
              'e@zerf.com.ar'
            ]
          }
        }
      });
      expect(response.statusCode).toBe(201);
      const dbUser = await User.findOne({ 'role.type': ROLES.LAWYER });
      Object.keys(updatedUser).forEach(field => {
        expect(dbUser[field]).toEqual(updatedUser[field]);
      });
    });
    test('It should update the user correctly with only one field', async () => {
      const response = await authRequest(token, 'put', '/me', { name: 'ANOTHER' });
      expect(response.statusCode).toBe(201);
      const dbUser = await User.findOne({ 'role.type': ROLES.LAWYER });
      expect(dbUser.name).toEqual('ANOTHER');
    });
    test('It should fail because body has invalid keys', async () => {
      const response = await authRequest(token, 'put', '/me', { invalidKey: 'invalid' });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1035');
      expect(response.body[0].message).toEqual('There are invalid fields in body');
    });
    test('It should fail because body has invalid keys: email', async () => {
      const response = await authRequest(token, 'put', '/me', {
        email: 'invalid@fake.com'
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1035');
      expect(response.body[0].message).toEqual('There are invalid fields in body: email cannot be updated');
    });
  });
});
