import { obtainDataFromMPSubscription } from './subscriptions.js';

import { findOneEntityAndUpdate } from '#utils/mongoose.js';
import { composePromises } from '#utils/promises.js';
import Payment, { isRejected } from '#models/mercadoPago/payment.js';
import { withTransaction } from '#helpers/mongo.js';
import { paymentResponseMapper } from '#mappers/mercadoPago/payments.js';
import { RECURRING_PAYMENT_VALIDATION } from '#constants/payments.js';
import Subscription from '#models/mercadoPago/subscription.js';
import User from '#models/users.js';
import { getPayment } from '#services/mercadopago.js';

const updateLastFourDigits = ({ subscriptionId, lastFourDigits }) =>
  withTransaction(session =>
    findOneEntityAndUpdate(
      Subscription,
      { _id: subscriptionId },
      { cardLastFourDigits: lastFourDigits },
      session
    )
  );

export const isRecurringPaymentValidation = payment =>
  payment.external_reference === RECURRING_PAYMENT_VALIDATION;

export const createPayment = paymentResponse =>
  composePromises([
    () =>
      withTransaction(session =>
        findOneEntityAndUpdate(
          Payment,
          { mercadoPagoId: paymentResponse.id },
          paymentResponseMapper(paymentResponse),
          session
        )
      ),
    () => Payment.findOne({ mercadoPagoId: paymentResponse.id })
  ])();

const obtainDataFromValidPayment = paymentResponse =>
  composePromises([
    () =>
      updateLastFourDigits({
        subscriptionId: paymentResponse.external_reference,
        lastFourDigits: paymentResponse.card.last_four_digits
      }),
    () => createPayment(paymentResponse),
    payment => Subscription.findById(payment.subscription),
    subscription =>
      subscription?.mercadoPagoId &&
      obtainDataFromMPSubscription({ mercadoPagoId: subscription.mercadoPagoId })
  ])();

// eslint-disable-next-line id-length
const updateFromRecurringPaymentValidation = ({ payer: { email }, card: { last_four_digits } }) =>
  composePromises([
    () => User.findOne({ email }),
    user =>
      withTransaction(session =>
        Subscription.findOneAndUpdate(
          { lawyer: user.id },
          { $set: { cardLastFourDigits: last_four_digits } },
          { session, sort: { createdAt: -1 } }
        )
      )
  ])();

export const obtainDataFromMPPayment = paymentId =>
  composePromises([
    () => getPayment(paymentId),
    paymentResponse =>
      isRecurringPaymentValidation(paymentResponse)
        ? !isRejected(paymentResponse) && updateFromRecurringPaymentValidation(paymentResponse)
        : obtainDataFromValidPayment(paymentResponse)
  ])();
