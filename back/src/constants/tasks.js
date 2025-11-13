export const TASK_TYPE = {
  EXPIRATION: 'expiration',
  REMINDER: 'reminder',
  AUDIENCE: 'audience',
  OTHER: 'other',
  UNDEFINED: 'undefined'
};

export const TASK_TYPE_EVENT_LABELS = {
  [TASK_TYPE.AUDIENCE]: 'Audiencia',
  [TASK_TYPE.EXPIRATION]: 'Vencimiento',
  [TASK_TYPE.REMINDER]: 'Recordatorio',
  [TASK_TYPE.OTHER]: 'Otro'
};

export const TASK_TYPE_COLORS = {
  [TASK_TYPE.AUDIENCE]: '#1B7857',
  [TASK_TYPE.EXPIRATION]: '#C14641',
  [TASK_TYPE.REMINDER]: '#7B61FF',
  [TASK_TYPE.OTHER]: '#005DB4',
  [TASK_TYPE.UNDEFINED]: '#CDD1D7'
};

export const TASK_STATES = {
  PENDING: 'pending',
  FINISHED: 'finished',
  IN_PROGRESS: 'inProgress'
};

export const TASK_STATES_LABELS = {
  [TASK_STATES.PENDING]: 'Pendiente',
  [TASK_STATES.FINISHED]: 'Finalizada',
  [TASK_STATES.IN_PROGRESS]: 'En progreso'
};

export const TASKS_UPDATED_PUSHER_EVENT = 'tasks-updated';

export const COMMON_EVENT_PROPERTIES = {
  calName: 'Ubuntu',
  startInputType: 'utc',
  startOutputType: 'utc',
  productId: 'Ubuntu'
};
