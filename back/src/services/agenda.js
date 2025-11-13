import { Agenda } from '@hokify/agenda';

import { getMongoConnectionString } from '../db.js';

import { importScheduledPJNFiles } from '#interactors/pjn/files.js';
import { SECONDS } from '#constants/time.js';

export const agenda = new Agenda({
  db: {
    address: getMongoConnectionString(),
    options: {
      authSource: 'admin'
    },
    collection: 'agendaJobs'
  },
  maxConcurrency: 1,
  defaultConcurrency: 1,
  lockLimit: 24,
  defaultLockLimit: 10,
  defaultLockLifetime: 30 * 60 * SECONDS
});

export const defineAgendaJobs = () => {
  agenda.define('import files', async () => {
    await importScheduledPJNFiles();
  });
};
