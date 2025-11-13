import { schema as Schema, mongoose } from '../../db.js';

import actionCommentSchema from '#models/pjn/actionCommentSchema.js';
import {
  createLookupPipelineAggregation,
  createMatchAggregation,
  createUnwindAggregation
} from '#utils/mongoose.js';
import Assignment from '#models/assignment.js';
import { toId } from '#helpers/mongo.js';
import Workspace from '#models/workspaces.js';
import { decodeUnicode } from '#helpers/string.js';

export const pjnActionSchema = new Schema(
  {
    type: String,
    presentationDate: Date,
    loadDate: Date,
    description: { $type: String, get: decodeUnicode },
    pdfUrl: String,
    extraDocumentUrl: String,
    orderId: Number,
    pjnFile: { $type: Schema.Types.ObjectId, ref: 'LegalCase' },
    wasNotified: { $type: Boolean, default: true },
    comments: { $type: [actionCommentSchema], default: [] },
    lastTimeChecked: Date
  },
  { typeKey: '$type', timestamps: true }
);

export const matchByLawyerIdAggregation = lawyer => [
  createMatchAggregation({
    $or: [
      { wasNotified: false },
      { wasNotified: { $exists: false } }
    ]
  }),
  createLookupPipelineAggregation(
    Assignment,
    { pjnFile: '$pjnFile' },
    [
      createMatchAggregation({
        $expr: {
          $and: [{ $eq: ['$workspace', toId(lawyer.workspace)] }, { $eq: ['$legalCase', '$$pjnFile'] }]
        }
      })
    ],
    'assignmentObj'
  ),
  createUnwindAggregation('$assignmentObj'),
  createLookupPipelineAggregation(
    Workspace,
    {},
    [
      createMatchAggregation({
        $expr: {
          $eq: ['$_id', toId(lawyer.workspace)]
        }
      })
    ],
    'workspaceObj'
  ),
  createUnwindAggregation('$workspaceObj'),
  createMatchAggregation({
    'assignmentObj.assignees': toId(lawyer.id),
    $expr: {
      $and: [
        { $in: ['$pjnFile', '$workspaceObj.importedCases'] },
        { $in: [toId(lawyer.id), '$workspaceObj.members'] }
      ]
    }
  })
];

export const PjnAction = mongoose.model('PjnAction', pjnActionSchema);
