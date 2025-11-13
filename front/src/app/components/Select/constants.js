import { ReactComponent as ArrowIcon } from '#assets/arrow-down.svg';
import { ReactComponent as Calendar } from '#assets/calendar.svg';

import SingleOption from './components/SingleOption';
import DateSelect from './components/DateSelect';

export const TYPE = {
  SINGLE_OPTION: 'singleOption',
  DATE: 'date'
};

export const COMPONENT = {
  [TYPE.SINGLE_OPTION]: SingleOption,
  [TYPE.DATE]: DateSelect
};

export const COMPONENT_TO_ICON = {
  [TYPE.SINGLE_OPTION]: ArrowIcon,
  [TYPE.DATE]: Calendar
};
