import { arrayOf, instanceOf, shape, string } from 'prop-types';

export const taskFilePropType = shape({
  url: string,
  uploadDate: instanceOf(Date),
  type: string
});

export const taskPropType = shape({
  title: string,
  description: string,
  startDate: instanceOf(Date),
  endDate: instanceOf(Date),
  reminder: instanceOf(Date),
  audienceLink: string,
  legalCase: string,
  workspace: string,
  legalAction: string,
  taskType: string,
  files: arrayOf(taskFilePropType),
  assignees: arrayOf(string)
});
