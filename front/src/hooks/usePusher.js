import { useMemo, useState } from 'react';

import { pusher } from '#services/PusherService';

export const usePusher = () => {
  const [connected, setConnected] = useState(pusher.connection.state === 'connected');
  const pusherInstance = useMemo(() => pusher, [connected]);

  pusher.connection.bind('connected', () => setConnected(true));

  return { pusher: pusherInstance };
};
