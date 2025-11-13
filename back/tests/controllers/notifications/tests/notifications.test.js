/* eslint-disable id-length */
import '../../../mocks/index.js';
import '../../../mocks/axios.js';

import { addDays } from '@Zerf-dev/utils';

import { authRequest, generateToken } from '../../../helpers/request.js';
import User from '../../../../src/models/users.js';
import notificationObj from '../../../mocks/notifications.js';
import credentialObj from '../../../mocks/credentials.js';
import legalCaseObj from '../../../mocks/legalCases.js';
import { prepareTests } from '../../../helpers/tests.js';
import { createManyNotifications, createNotification } from '../../../factories/notifications.js';
import { PjnNotification } from '../../../../src/models/pjn/notifications/notification.js';
import { NOTIFICATION_EDITABLE_FIELDS } from '../../../../src/validations/notifications.js';
import { createOtherUser, createUser } from '../../../factories/users.js';
import { createLegalCase } from '../../../factories/legalCases.js';
import { createCredential } from '../../../factories/credential.js';
import {
  associateOtherUserToWorkspace,
  associateUserToWorkspace,
  createWorkspace
} from '../../../factories/workspaces.js';

let token = '';

const { pjnNotification } = notificationObj;
const { pjnCase } = legalCaseObj;
const { defaultCredential } = credentialObj;

const generateNewToken = async () => {
  token = await generateToken();
  const workspace = await createWorkspace();
  await User.findOneAndUpdate({}, { $set: { workspace: workspace.id } });
};

describe('notifications controller', () => {
  prepareTests('ubuntuTestingNotificationsDB', generateNewToken, generateNewToken);
  describe('get pjn notifications', () => {
    test('It should get the notifications correctly', async () => {
      const user = await User.findOne();
      await createManyNotifications(5, user, pjnNotification);
      const response = await authRequest(token, 'get', '/notifications');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(5);
    });
    test('It should get an empty array if there are no notifications', async () => {
      const response = await authRequest(token, 'get', '/notifications');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(0);
    });
    test('It should get the notifications filtered by time range', async () => {
      const pivotDay = pjnNotification.date;
      const dateFrom = addDays(pivotDay, -1).toISOString();
      const dateTo = addDays(pivotDay, 1).toISOString();
      const pjnNotificationOutOfRange = { ...pjnNotification, date: addDays(pivotDay, -2) };
      const user = await User.findOne();
      const credential = await createCredential(defaultCredential, user);
      await createManyNotifications(3, user, { ...pjnNotification, credential: credential.id });
      await createManyNotifications(
        2,
        user,
        { ...pjnNotificationOutOfRange, credential: credential.id },
        true
      );
      const response = await authRequest(
        token,
        'get',
        `/notifications?pjnnotifications[filter][date][gte.date]=${dateFrom}&pjnnotifications[filter][date][lte.date]=${dateTo}`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(3);
    });
  });
  describe('update pjn notification', () => {
    test('It should update the notification correctly', async () => {
      const user = await User.findOne();
      const { id } = await createNotification(pjnNotification, user);
      const response = await authRequest(token, 'put', `/notifications/${id}`, {
        pdfWasOpened: true
      });
      const savedNotification = await PjnNotification.findById(id);
      expect(response.statusCode).toBe(201);
      expect(savedNotification.pdfWasOpened).toBeTruthy();
    });
    test('it should fail if the notification does not exist', async () => {
      const response = await authRequest(token, 'put', '/notifications/41224d776a326fb40f000001', {
        pdfWasOpened: true
      });
      expect(response.body[0].message).toEqual(
        'The notification with id 41224d776a326fb40f000001 was not found'
      );
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1052');
    });
    test('It should fail because body has invalid keys: date', async () => {
      const user = await User.findOne();
      const { id } = await createNotification(pjnNotification, user);
      const response = await authRequest(token, 'put', `/notifications/${id}`, {
        date: 'Sun Aug 08 2021 15:00:00 GMT-0300 (hora estándar de Argentina)'
      });
      expect(response.body[0].message).toEqual(
        `There are invalid fields in body: only ${NOTIFICATION_EDITABLE_FIELDS} can be updated`
      );
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1056');
    });
    test('It should fail because user is not the owner of the legal case', async () => {
      const otherUser = await createUser();
      const { id } = await createNotification(pjnNotification, otherUser);
      const response = await authRequest(token, 'put', `/notifications/${id}`, {
        pdfWasOpened: true
      });
      expect(response.body[0].message).toEqual('User does not have access to this case');
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1053');
    });
  });
  describe('update legal case particular notification config', () => {
    describe('valid requests', () => {
      it('should create the notification config correctly', async () => {
        const user = await User.findOne();
        await associateUserToWorkspace(user);
        const credential = await createCredential(defaultCredential, user);
        const { id } = await createLegalCase({ ...pjnCase, credential: credential.id }, user);
        await User.updateOne(
          {},
          {
            $set: {
              credentials: [credential.id]
            }
          }
        );
        const response = await authRequest(token, 'post', `/legalCases/${id}/notificationConfig`, {
          cardNotificationIsActive: true,
          actionNotificationsStatesToNotify: []
        });

        const updatedUser = await User.findOne();
        const { particularNotifications } = updatedUser;

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Particular config updated successfully');
        expect(particularNotifications.length).toBe(1);
        expect(particularNotifications[0].id.toString()).toBe(id.toString());
        expect(particularNotifications[0].cardNotificationIsActive).toBeTruthy();
        expect(particularNotifications[0].actionNotificationsStatesToNotify.length).toEqual(0);
      });

      it('should just update the existing one if the notification config already exists', async () => {
        const user = await User.findOne();
        await associateUserToWorkspace(user);
        const credential = await createCredential(defaultCredential, user);
        const { id } = await createLegalCase({ ...pjnCase, credential: credential.id }, user);
        await User.updateOne(
          {},
          {
            $set: {
              credentials: [credential.id],
              particularNotifications: [{ _id: id, cardNotificationIsActive: true }]
            }
          }
        );
        const response = await authRequest(token, 'post', `/legalCases/${id}/notificationConfig`, {
          cardNotificationIsActive: false,
          actionNotificationsStatesToNotify: []
        });

        const updatedUser = await User.findOne();
        const { particularNotifications } = updatedUser;

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Particular config updated successfully');
        expect(particularNotifications.length).toBe(1);
        expect(particularNotifications[0].id.toString()).toBe(id.toString());
        expect(particularNotifications[0].cardNotificationIsActive).toBeFalsy();
        expect(particularNotifications[0].actionNotificationsStatesToNotify.length).toEqual(0);
      });
    });

    describe('invalid requests', () => {
      it('should fail if the legal case does not exist', async () => {
        const response = await authRequest(
          token,
          'post',
          '/legalCases/41224d776a326fb40f000001/notificationConfig'
        );
        expect(response.body[0].message).toEqual(
          'The legalCase with id 41224d776a326fb40f000001 was not found'
        );
        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1062');
      });

      it('should fail if the user is not the lawyer of the legal case', async () => {
        const otherUser = await createOtherUser();
        await associateOtherUserToWorkspace(otherUser);
        const { id } = await createLegalCase(pjnCase, otherUser);
        const response = await authRequest(token, 'post', `/legalCases/${id}/notificationConfig`);
        expect(response.body[0].message).toEqual('User does not have access to this case');
        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1048');
      });
    });
  });
  describe('delete legal case particular notification config', () => {
    test('it should delete the notification config correctly', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const credential = await createCredential(defaultCredential, user);
      const { id } = await createLegalCase({ ...pjnCase, credential: credential.id }, user);
      await User.updateOne(
        {},
        {
          $set: {
            credentials: [credential.id],
            particularNotifications: [{ _id: id, cardNotificationIsActive: true }]
          }
        }
      );
      const response = await authRequest(token, 'delete', `/legalCases/${id}/notificationConfig`);
      const updatedUser = await User.findOne();
      expect(response.statusCode).toBe(200);
      expect(updatedUser.particularNotifications.length).toBe(0);
    });
    test('it should fail if the legal case does not exist', async () => {
      const response = await authRequest(
        token,
        'delete',
        '/legalCases/41224d776a326fb40f000001/notificationConfig'
      );
      expect(response.body[0].message).toEqual(
        'The legalCase with id 41224d776a326fb40f000001 was not found'
      );
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1062');
    });
    test('it should fail if the user is not the lawyer of the legal case', async () => {
      const otherUser = await createOtherUser();
      await associateOtherUserToWorkspace(otherUser);
      const { id } = await createLegalCase(pjnCase, otherUser);
      const response = await authRequest(token, 'delete', `/legalCases/${id}/notificationConfig`);
      expect(response.body[0].message).toEqual('User does not have access to this case');
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
    });
  });
});
