/* eslint-disable line-comment-position */
import { mongoose, schema as Schema } from '../../db.js';

import cancelReasonSchema from './cancelReason.js';

import {
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_PLANS_PERIOD,
  SUBSCRIPTION_STATES
} from '#constants/subscriptions.js';

const schema = new Schema(
  {
    lawyer: { type: Schema.Types.ObjectId, ref: 'User' },
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' },
    mercadoPagoId: String,
    paymentMethodId: String,
    nextPaymentDate: Date,
    chargedQuantity: Number,
    chargedAmount: Number,
    lastChargedDate: Date,
    lastChargedAmount: Number,
    cardId: Number,
    cardLastFourDigits: String,
    chargeStatus: String,
    status: {
      type: String,
      enum: Object.values(SUBSCRIPTION_STATES),
      default: SUBSCRIPTION_STATES.PENDING
    },
    plan: { type: String, enum: Object.values(SUBSCRIPTION_PLANS) },
    period: { type: String, enum: Object.values(SUBSCRIPTION_PLANS_PERIOD) },
    cancelReason: cancelReasonSchema
  },
  { timestamps: true }
);

const Subscription = mongoose.model('Subscription', schema);

export default Subscription;
