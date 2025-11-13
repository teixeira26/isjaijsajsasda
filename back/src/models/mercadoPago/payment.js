import { mongoose, schema as Schema } from '../../db.js';

import { PAYMENT_STATUS, PAYMENT_TYPES } from '#constants/payments.js';

const schema = new Schema(
  {
    subscription: { type: Schema.Types.ObjectId, ref: 'Subscription' },
    mercadoPagoId: String,
    dateApproved: Date,
    dateOfExpiration: Date,
    moneyReleaseDate: Date,
    paymentMethodId: String,
    paymentTypeId: { type: String, enum: Object.values(PAYMENT_TYPES) },
    status: { type: String, enum: Object.values(PAYMENT_STATUS) },
    statusDetail: String,
    payerEmail: String,
    transactionAmount: Number
  },
  { timestamps: true }
);

const isStatus = status => payment => payment.status === status;
export const isRejected = isStatus(PAYMENT_STATUS.REJECTED);

export default mongoose.model('Payment', schema);
