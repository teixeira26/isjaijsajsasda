import mailchimp from '@mailchimp/mailchimp_transactional';

jest.mock('@mailchimp/mailchimp_transactional', () => () => ({ messages: { sendTemplate: jest.fn() } }));

export default mailchimp;
