/* eslint-disable id-length */
import { schema as Schema, mongoose } from '../../../db.js';

import {
  createLookupAggregation,
  createLookupPipelineAggregation,
  createMatchAggregation,
  createReplaceRootAggregation
} from '#utils/mongoose.js';
import LegalCase from '#models/cases.js';
import Assignment from '#models/assignment.js';
import { toId } from '#helpers/mongo.js';
import User from '#models/users.js';
import { decodeUnicode } from '#helpers/string.js';

const pjnNotificationSchema = new Schema(
  {
    date: Date,
    pjnFile: {
      number: String,
      jurisdiction: String,
      cover: { type: String, get: decodeUnicode }
    },
    pdfUrl: String,
    pjnId: String,
    pdfWasOpened: { type: Boolean, default: false },
    wasNotified: { type: Boolean, default: false },
    lawyer: { type: Schema.Types.ObjectId, ref: 'User' },
    credentials: [{ type: Schema.Types.ObjectId, ref: 'Credential' }]
  },
  { timestamps: true }
);

export const notificationAggregation = workspace => [
  createLookupPipelineAggregation(
    LegalCase,
    { pjnFile: '$pjnFile' },
    [
      createMatchAggregation({
        $expr: {
          $and: [
            { $eq: ['$caseType.typeFields.number', '$$pjnFile.number'] },
            { $eq: ['$caseType.typeFields.jurisdiction', '$$pjnFile.jurisdiction'] }
          ]
        }
      })
    ],
    'pjnFileObj'
  ),
  createReplaceRootAggregation({
    $mergeObjects: ['$$ROOT', { pjnFileObj: { $arrayElemAt: ['$pjnFileObj', 0] } } ]
  }),
  createLookupPipelineAggregation(
    Assignment,
    { pjnFile: '$pjnFileObj._id' },
    [
      createMatchAggregation({
        $expr: {
          $and: [
            { $eq: ['$workspace', toId(workspace)] },
            { $eq: ['$legalCase', '$$pjnFile'] }
          ]
        }
      })
    ],
    'assignmentObj'
  ),
  createReplaceRootAggregation({
    $mergeObjects: ['$$ROOT', { assignmentObj: { $arrayElemAt: ['$assignmentObj', 0] } }]
  }),

  {
    $lookup: {
      from: 'credentials',
      localField: 'credentials',
      foreignField: '_id',
      as: 'credentials'
    }
  }
];

export const notificationAggregationForQuery = (workspace, lawyer, assigned) => [
  ...notificationAggregation(workspace),
  createLookupAggregation(User, 'assignmentObj.assignees', '_id', 'assigneesArray'),
  ...(assigned
    ? [
        createMatchAggregation({
          'assignmentObj.assignees': toId(lawyer.id)
        })
      ]
    : [])
];

export const notificationAggregationWithLawyer = lawyer => [
  createMatchAggregation({ wasNotified: false }),
  ...notificationAggregation(lawyer.workspace),
  createMatchAggregation({
    'assignmentObj.assignees': toId(lawyer.id)
  })
];

export const PjnNotification = mongoose.model('PjnNotification', pjnNotificationSchema);
