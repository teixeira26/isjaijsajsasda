import { TASK_STATES, TASK_TYPE } from '../../src/constants/tasks.js';

const taskObj = {
  task: {
    title: 'Task 1',
    description: 'Task 1 description',
    startDate: '2021-08-01T18:00:00.000Z',
    endDate: '2021-08-01T18:00:00.000Z',
    reminder: '2021-08-01T18:00:00.000Z',
    audienceLink: 'https://www.google.com',
    legalCase: '60c5b5b0b0c5b5001b8b8b5c',
    workspace: '60c5b5b0b0c5b5001b8b8b5c',
    legalAction: '60c5b5b0b0c5b5001b8b8b5c',
    taskType: TASK_TYPE.AUDIENCE,
    status: TASK_STATES.PENDING
  }
};

export default taskObj;
