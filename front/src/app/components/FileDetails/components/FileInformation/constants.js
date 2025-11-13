import { PART_OPTIONS } from '#constants/SelectOptions/parts';

import { getOptions } from './utils';

export const FILE_STATE_OPTIONS_IDS = {
  START: 'start',
  TEST: 'test',
  ALLEGATIONS: 'allegations',
  JUDGMENT: 'judgment',
  EXECUTION: 'execution'
};

export const FILE_STATE_OPTIONS = getOptions('FILE_STATE_OPTIONS', FILE_STATE_OPTIONS_IDS);

export const SELECT_OPTIONS = {
  part: PART_OPTIONS,
  fileState: FILE_STATE_OPTIONS
};
