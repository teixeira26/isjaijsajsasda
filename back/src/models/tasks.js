import { schema as Schema, mongoose } from '../db.js';

import taskFileSchema from './taskFile.js';
import Workspace from './workspaces.js';

import { TASK_STATES, TASK_TYPE } from '#constants/tasks.js';
import { createLookupAggregation, createMatchAggregation, createUnwindAggregation } from '#utils/mongoose.js';
import { SUBSCRIPTION_STATES } from '#constants/subscriptions.js';
import { currentDate } from '#utils/date/index.js';

const taskSchema = new Schema(
  {
    title: String,
    description: String,
    startDate: Date,
    endDate: Date,
    reminder: Date,
    audienceLink: String,
    legalCase: { type: Schema.Types.ObjectId, ref: 'LegalCase', required: false },
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' },
    legalAction: { type: Schema.Types.ObjectId, ref: 'PjnAction' },
    taskType: { type: String, enum: Object.values(TASK_TYPE) },
    status: { type: String, enum: Object.values(TASK_STATES), default: TASK_STATES.PENDING },
    files: [taskFileSchema],
    assignees: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    caseAssignees: [{ type: Schema.Types.ObjectId, ref: 'User' }]
  },
  { timestamps: true }
);

const Task = mongoose.model('Task', taskSchema);

export const createTasksReminderAggregation = () => [
  createLookupAggregation(Workspace, 'workspace', '_id', 'workspaceObj'),
  createUnwindAggregation('$workspaceObj'),
  createMatchAggregation({
    reminder: { $exists: true, $gt: currentDate() },
    'workspaceObj.isDeleted': false,
    $or: [
      {
        'workspaceObj.subscriptionStatus': {
          $in: [SUBSCRIPTION_STATES.AUTHORIZED, SUBSCRIPTION_STATES.PENDING]
        }
      },
      {
        'workspaceObj.subscriptionStatus': {
          $in: [SUBSCRIPTION_STATES.FREE_TRIAL, SUBSCRIPTION_STATES.CANCELLED]
        },
        'workspaceObj.freeTrialEndDate': { $gt: currentDate() }
      }
    ]
  })
];

export default Task;
