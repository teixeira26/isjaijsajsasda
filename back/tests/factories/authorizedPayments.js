export const mapExpectedAuthorizedPayment = authorizedPayment => ({
  type: authorizedPayment.type,
  status: authorizedPayment.status,
  dateCreated: authorizedPayment.dateCreated.toString(),
  lastModified: authorizedPayment.lastModified.toString(),
  retryAttempt: authorizedPayment.retryAttempt,
  debitDate: authorizedPayment.debitDate.toString(),
  transactionAmount: authorizedPayment.transactionAmount,
  paymentId: authorizedPayment.paymentId
});

export const mapReceivedAuthorizedPayment = payment => ({
  type: payment.type,
  status: payment.status,
  dateCreated: payment.date_created.toString(),
  lastModified: payment.last_modified.toString(),
  retryAttempt: payment.retry_attempt,
  debitDate: payment.debit_date.toString(),
  transactionAmount: payment.transaction_amount,
  paymentId: payment.payment.id
});
