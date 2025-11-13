import { createScript } from './script.js';

import { updateAllLawyersFilesOtherTables } from '#interactors/pjn/files.js';

// TODO: Change to update only from credential.
createScript('update all lawyers files other tables', updateAllLawyersFilesOtherTables);
