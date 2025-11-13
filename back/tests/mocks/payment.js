import userObj from './user.js';

const defaultPaymentDate = new Date(2026, 1, 1);

const { ownerUser: defaultUser } = userObj;

export default {
  paymentResponse: {
    date_approved: defaultPaymentDate,
    date_of_expiration: defaultPaymentDate,
    money_release_date: defaultPaymentDate,
    payment_method_id: 'debvisa',
    payment_type_id: 'debit_card',
    status: 'authorized',
    status_detail: 'accredited',
    payer: {
      email: defaultUser.email
    },
    card: {
      last_four_digits: 1234
    },
    transaction_amount: 100,
    id: '123456'
  }
};
