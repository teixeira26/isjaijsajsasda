import Assignee from '#components/Assignee';
import { getName } from '#components/Assignee/utils';
import { legalCasesToOption } from '#components/CreateEventModal/utils';
import { MONGO_KEYS } from '#constants/query';

export const mapLegalCaseOptions = options =>
  options?.result?.map(option => ({
    ...legalCasesToOption(option),
    value: [option.id],
    dbKey: MONGO_KEYS.IN,
    labelClassName: '!overflow-hidden !overflow-ellipsis !whitespace-nowrap !m-0',
    containerClassName:
      'flex flex-row-reverse items-center justify-between rounded-xl border-neutral-300 border w-full gap-2 p-3 mt-2 cursor-pointer hover:bg-neutral-100'
  }));

export const mapAssignees = assignees =>
  assignees?.map(option => ({
    ...option,
    value: [option.id],
    label: getName(option?.fullName, option?.name, option?.surname),
    dbKey: MONGO_KEYS.IN,
    Component: Assignee
  }));

export const mapFilters = filters =>
  filters.map(item => ({
    ...item,
    containerClassName: 'cursor-pointer'
  }));
