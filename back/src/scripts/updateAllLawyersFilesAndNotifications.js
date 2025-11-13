import { createScript } from './script.js';

import { updateAllLawyersFilesAndNotifications } from '#interactors/pjn/files.js';

// TODO: Change to update only from credential.
createScript('update all lawyers files and notifications', updateAllLawyersFilesAndNotifications);
