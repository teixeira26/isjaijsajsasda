export const paymentResponseMapper = ({
  date_approved: dateApproved,
  date_of_expiration: dateOfExpiration,
  money_release_date: moneyReleaseDate,
  payment_method_id: paymentMethodId,
  payment_type_id: paymentTypeId,
  status,
  status_detail: statusDetail,
  payer: { email: payerEmail },
  transaction_amount: transactionAmount,
  id: mercadoPagoId,
  external_reference
}) => ({
  dateApproved,
  dateOfExpiration,
  moneyReleaseDate,
  paymentMethodId,
  paymentTypeId,
  status,
  statusDetail,
  payerEmail,
  transactionAmount,
  subscription: external_reference,
  mercadoPagoId
});
