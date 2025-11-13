export const mapExpectedPayment = payment => ({
  dateApproved: payment.dateApproved?.toString?.(),
  dateOfExpiration: payment.dateOfExpiration?.toString?.(),
  moneyReleaseDate: payment.moneyReleaseDate?.toString?.(),
  paymentMethodId: payment.paymentMethodId,
  paymentTypeId: payment.paymentTypeId,
  status: payment.status,
  statusDetail: payment.statusDetail,
  payerEmail: payment.payerEmail,
  transactionAmount: payment.transactionAmount
});

export const mapReceivedPayment = payment => ({
  dateApproved: payment.date_approved?.toString?.(),
  dateOfExpiration: payment.date_of_expiration?.toString?.(),
  moneyReleaseDate: payment.money_release_date?.toString?.(),
  paymentMethodId: payment.payment_method_id,
  paymentTypeId: payment.payment_type_id,
  status: payment.status,
  statusDetail: payment.status_detail,
  payerEmail: payment.payer.email,
  transactionAmount: payment.transaction_amount
});
