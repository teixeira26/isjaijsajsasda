import { TYPE } from '#constants/tasks';

const { AUDIENCE, REMINDER, EXPIRATION, OTHER, UNDEFINED } = TYPE;

export const TYPE_COLOR = {
  [AUDIENCE]: { stroke: 'border-purple-100', color: 'bg-purple-200', bgColor: 'bg-purple-100' },
  [REMINDER]: { stroke: 'border-genoa', color: 'bg-iceberg', bgColor: 'bg-genoa' },
  [EXPIRATION]: { stroke: 'border-danger-300', color: 'bg-danger-200', bgColor: 'bg-danger-300' },
  [OTHER]: { stroke: 'border-neutral-600', color: 'bg-neutral-200', bgColor: 'bg-neutral-600' },
  [UNDEFINED]: { stroke: 'border-neutral-300', color: 'bg-neutral-300', bgColor: 'bg-neutral-300' }
};
