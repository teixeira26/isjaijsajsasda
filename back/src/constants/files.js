import { PjnNotification } from '#models/pjn/notifications/notification.js';
import { PjnAction } from '#models/pjn/pjnAction.js';
import { PjnEvidence } from '#models/pjn/pjnEvidence/pjnEvidence.js';
import Task from '#models/tasks.js';

export const ENTITIES_WITH_PDF = {
  ACTIONS: 'actions',
  NOTIFICATIONS: 'notifications',
  EVIDENCES: 'evidences',
  TASKS: 'tasks'
};

export const GET_ENTITY_BY_TYPE = {
  [ENTITIES_WITH_PDF.ACTIONS]: id => PjnAction.findById(id),
  [ENTITIES_WITH_PDF.NOTIFICATIONS]: id => PjnNotification.findById(id),
  [ENTITIES_WITH_PDF.EVIDENCES]: id => PjnEvidence.findById(id),
  [ENTITIES_WITH_PDF.TASKS]: id => Task.findById(id)
};
