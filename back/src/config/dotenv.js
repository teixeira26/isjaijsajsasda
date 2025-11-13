import dotenv from 'dotenv';

import { SECRETS_FILE_PER_ENV } from '#constants/secrets.js';

dotenv.config({ path: SECRETS_FILE_PER_ENV[process.env.NODE_ENV] });
