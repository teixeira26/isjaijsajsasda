export const IMAGE_TYPES = ['.png', '.jpeg', '.jpg', '.gif'];
export const DOC_TYPES = [
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.txt',
  '.rtf',
  '.csv',
  '.zip',
  '.rar'
];

export const IMAGE_EXTENSIONS = IMAGE_TYPES.map(type => type.replace('.', 'image/'));

const byteToMB = 1000000;

export const MAX_FILE_SIZE = 25 * byteToMB;
