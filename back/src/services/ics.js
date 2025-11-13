import { createEvents } from 'ics';

import TasksExportError from '#errors/tasksExportError.js';

export const createIcsEvents = events => {
  const { error, value } = createEvents(events);
  if (error || !value) {
    throw new TasksExportError(error?.message || 'Error exporting calendar');
  }
  return value;
};
