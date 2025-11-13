import { catchRequest, endRequest } from '#helpers/request.js';

export const sendEmail = async ({ body }, res) => {
  try {
    const { to, subject, text, html } = body;

    if (!to || !subject || (!text && !html)) {
      return res.status(400).json({ 
        error: 'Missing required fields: to, subject, and (text or html)' 
      });
    }

    const mailchimp = (await import('@mailchimp/mailchimp_transactional')).default;
    const client = mailchimp(process.env.MAILCHIMP_API_KEY);
    
    await client.messages.send({
      message: {
        from_email: process.env.MAILCHIMP_EMAIL_FROM || 'noreply@ubuntulaw.com',
        from_name: 'Ubuntu Law System',
        subject,
        to: [{ email: to, type: 'to' }],
        text,
        html: html || text
      }
    });

    return endRequest({
      response: { message: 'Email sent successfully' },
      code: 200,
      res
    });
  } catch (error) {
    return catchRequest({
      err: error,
      res,
      message: 'Error sending email',
      internalCode: '2002'
    });
  }
};