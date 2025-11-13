/* eslint-disable import/no-mutable-exports */
import Pusher from 'pusher';

import { createService } from '#utils/services/index.js';
import { SERVICES } from '#constants/services.js';

export let pusherClient = {};

export const createPusherClient = () => {
  pusherClient = new Pusher({
    appId: process.env.PUSHER_APP_ID,
    key: process.env.PUSHER_APP_KEY,
    secret: process.env.PUSHER_SECRET,
    useTLS: true,
    cluster: process.env.PUSHER_CLUSTER
  });
};

export const userPusherChannel = user => `user-${user.id}`;
export const workspacePusherChannel = workspace => `workspace-${workspace.id}`;

export const triggerUserPusherEvent = (user, event, data) =>
  createService({
    functions: [
      () => pusherClient?.trigger?.(userPusherChannel(user), event, data) || Promise.resolve(),
      () => ({ ok: true })
    ],
    service: SERVICES.TRIGGER_USER_PUSHER
  });

export const triggerWorkspacePusherEvent = (workspace, event, data) =>
  createService({
    functions: [
      () => pusherClient.trigger(workspacePusherChannel(workspace), event, data),
      () => ({ ok: true })
    ],
    service: SERVICES.TRIGGER_WORKSPACE_PUSHER
  });
