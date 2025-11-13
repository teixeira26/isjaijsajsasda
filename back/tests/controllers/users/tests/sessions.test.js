import '../../../mocks/index.js';
import '../../../mocks/mailchimp.js';

import { decodeLogin as decode } from '../../../../src/services/session.js';
import { authRequest, generateToken, publicRequest } from '../../../helpers/request.js';
import userObj from '../../../mocks/user.js';
import { createUser } from '../../../factories/users.js';
import { compareFields, prepareTests } from '../../../helpers/tests.js';
import { ROLES } from '../../../../src/constants/users.js';

const { user } = userObj;

describe('sessions', () => {
  prepareTests('ubuntuTestingSessionsDB');
  describe('sign in', () => {
    describe('existing user', () => {
      test('It should have a successful response signing in', async () => {
        await createUser();
        const response = await publicRequest('post', '/sign_in', {
          email: user.email
        });
        expect(response.statusCode).toBe(200);
        expect(response.body.expirationTime).toBe('1h');
        expect(response.body.role).toBe(ROLES.LAWYER);
        const { token } = response.body;
        const email = await decode(token).data;
        expect(email).toEqual(user.email);
      });
      test('It should fail because of no email was sent', async () => {
        await createUser();
        const response = await publicRequest('post', '/sign_in', {});
        expect(response.statusCode).toBe(400);
        expect(response.body[0].message).toBe('email must be present and should be valid');
        expect(response.body[0].internal_code).toBe('0034');
      });
    });
    describe('new user', () => {
      test('It should create the user', async () => {
        const response = await publicRequest('post', '/sign_in', { email: 'new@zerf.com.ar' });
        expect(response.statusCode).toBe(200);
        compareFields(response.body, { email: 'new@zerf.com.ar', role: ROLES.LAWYER });
      });
    });
  });
  describe('authenticated routes', () => {
    describe('user routes', () => {
      test('It should be authenticated as user if ask for actives details', async () => {
        const response = await publicRequest('get', '/me');
        expect(response.statusCode).toBe(401);
        expect(response.body[0].message).toBe('No token was set');
        expect(response.body[0].internal_code).toBe('2000');
      });
    });
    describe('admin routes', () => {
      test('It should be authenticated as admin if ask for updating users using user token', async () => {
        await createUser();
        const token = await generateToken();
        const response = await authRequest(token, 'put', '/admin/users/asd');
        expect(response.statusCode).toBe(403);
        expect(response.body[0].message).toBe("User 'hi@hi.com' has not supported role");
        expect(response.body[0].internal_code).toBe('2005');
      });
      test('It should be authenticated as admin if ask for edit users', async () => {
        const response = await publicRequest('put', '/admin/users/asd');
        expect(response.statusCode).toBe(401);
        expect(response.body[0].message).toBe('No token was set');
        expect(response.body[0].internal_code).toBe('2000');
      });
    });
  });
  describe('check email', () => {
    describe('existing user', () => {
      test('It should respond that the user was not logged with google', async () => {
        await createUser(user);
        await publicRequest('post', '/sign_in', { email: user.email });

        const response = await publicRequest('get', `/check_email?email=${user.email}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.authWithGoogle).toBe(false);
      });
      test('It should respond that the user was logged with google', async () => {
        await createUser({ ...user, authWithGoogle: true });
        await publicRequest('post', '/sign_in', { email: user.email });

        const response = await publicRequest('get', `/check_email?email=${user.email}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.authWithGoogle).toBe(true);
      });
    });
    describe('not existing or not active user', () => {
      test('it should respond 404', () =>
        publicRequest('get', `/check_email?email=${user.email}`).then(response => {
          expect(response.statusCode).toBe(404);
        }));
    });
  });
});
