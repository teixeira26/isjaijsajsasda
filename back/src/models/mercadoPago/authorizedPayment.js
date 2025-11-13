import { mongoose, schema as Schema } from '../../db.js';

import { AUTHORIZED_PAYMENT_STATUS } from '#constants/payments.js';

const schema = new Schema(
  {
    subscription: { type: Schema.Types.ObjectId, ref: 'Subscription' },
    mercadoPagoId: String,
    type: String,
    dateCreated: Date,
    lastModified: Date,
    transactionAmount: Number,
    debitDate: Date,
    retryAttempt: Number,
    summarized: String,
    status: { type: String, enum: Object.values(AUTHORIZED_PAYMENT_STATUS) },
    paymentId: String
  },
  { timestamps: true }
);

export default mongoose.model('AuthorizedPayment', schema);
