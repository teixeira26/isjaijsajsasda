export const mapAuthorizedResponse = ({
  external_reference,
  id: mercadoPagoId,
  type,
  date_created: dateCreated,
  last_modified: lastModified,
  transaction_amount: transactionAmount,
  debit_date: debitDate,
  retry_attempt: retryAttempt,
  summarized,
  status,
  payment: { id: paymentId }
}) => ({
  subscription: external_reference,
  mercadoPagoId,
  type,
  dateCreated,
  lastModified,
  transactionAmount,
  debitDate,
  retryAttempt,
  summarized,
  status,
  paymentId
});
