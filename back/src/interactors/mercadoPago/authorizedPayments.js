import { obtainDataFromMPSubscription } from './subscriptions.js';

import { composePromises } from '#utils/promises.js';
import { withTransaction } from '#helpers/mongo.js';
import { findOneEntityAndUpdate } from '#utils/mongoose.js';
import AuthorizedPayment from '#models/mercadoPago/authorizedPayment.js';
import { mapAuthorizedResponse } from '#mappers/mercadoPago/authorizedPayments.js';
import Subscription from '#models/mercadoPago/subscription.js';
import { getAuthorizedPayment } from '#services/mercadopago.js';

const createAuthorizedPayment = authorizedPaymentResponse =>
  composePromises([
    () =>
      withTransaction(session =>
        findOneEntityAndUpdate(
          AuthorizedPayment,
          { mercadoPagoId: authorizedPaymentResponse.id },
          mapAuthorizedResponse(authorizedPaymentResponse),
          session
        )
      ),
    () => AuthorizedPayment.findOne({ mercadoPagoId: authorizedPaymentResponse.id })
  ])();

/* eslint-disable id-length */
export const obtainDataFromMPAuthorizedPayment = authorizedPaymentId =>
  composePromises([
    () => getAuthorizedPayment(authorizedPaymentId),
    authorizedPaymentResponse => createAuthorizedPayment(authorizedPaymentResponse),
    authorizedPayment => Subscription.findById(authorizedPayment.subscription),
    subscription =>
      subscription?.mercadoPagoId &&
      obtainDataFromMPSubscription({ mercadoPagoId: subscription.mercadoPagoId })
  ])();
