import Pusher from 'pusher';

import { createPusherClient } from '../../src/services/pusher.js';

jest.mock('pusher', () => jest.fn());

const triggerMock = jest.fn().mockResolvedValue({ ok: true });

Pusher.mockImplementation(() => ({ trigger: triggerMock }));

createPusherClient();

export default Pusher;
