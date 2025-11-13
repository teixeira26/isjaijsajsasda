export default {
  pjnAction: {
    type: 'MOVIMIENTO',
    presentationDate: 'Sun Aug 01 2021 15:00:00 GMT-0300 (hora estándar de Argentina)',
    loadDate: 'Sun Aug 01 2021 15:00:00 GMT-0300 (hora estándar de Argentina)',
    description: 'A description',
    pdfUrl: 'https://ubuntu/pdf/test.pdf?entity=actions&entityId=60c5b5b0b0c5b5001b8b8b5c',
    comments: []
  },
  pjnActionWithComments: {
    type: 'MOVIMIENTO',
    presentationDate: 'Sun Aug 01 2021 15:00:00 GMT-0300 (hora estándar de Argentina)',
    loadDate: 'Sun Aug 01 2021 15:00:00 GMT-0300 (hora estándar de Argentina)',
    description: 'A description',
    pdfUrl: 'www.google.com',
    comments: [
      {
        content: 'A comment',
        date: 'Sun Aug 01 2021 15:00:00 GMT-0300 (hora estándar de Argentina)'
      },
      {
        content: 'A comment 2',
        date: 'Sun Aug 02 2021 17:00:00 GMT-0300 (hora estándar de Argentina)'
      }
    ]
  },
  pjnActionWithOtherType: {
    type: 'other',
    presentationDate: 'Sun Aug 01 2021 15:00:00 GMT-0300 (hora estándar de Argentina)',
    loadDate: 'Sun Aug 01 2021 15:00:00 GMT-0300 (hora estándar de Argentina)',
    description: 'A description',
    pdfUrl: 'www.google.com'
  }
};
