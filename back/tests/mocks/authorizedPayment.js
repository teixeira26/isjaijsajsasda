const defaultPaymentDate = new Date(2026, 1, 1);

export default {
  authorizedPaymentResponse: {
    id: '123456',
    type: 'recurring',
    status: 'processed',
    date_created: defaultPaymentDate,
    last_modified: defaultPaymentDate,
    retry_attempt: 1,
    next_retry_date: defaultPaymentDate,
    debit_date: defaultPaymentDate,
    payment: {
      id: '78910'
    },
    transaction_amount: 100
  }
};
