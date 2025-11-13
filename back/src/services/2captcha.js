import Client from 'node_two_captcha';

import { SECONDS } from '#constants/time.js';
import { createService } from '#utils/services/index.js';
import { SERVICES } from '#constants/services.js';

const client =
  process.env.NODE_ENV !== 'testing' &&
  new Client(process.env.TWOCAPTCHA_API_KEY, { timeout: 120 * SECONDS, throwErrors: true });

export const solveCaptcha = (googlekey, pageurl) =>
  createService({
    functions: [() => client.decodeRecaptchaV2({ googlekey, pageurl }), data => ({ ok: true, data })],
    service: SERVICES.TWOCAPTCHA
  });
