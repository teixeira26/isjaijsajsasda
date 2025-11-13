import { createReadSignedUrl, createWriteSignedUrl, downloadCsv } from '#controllers/files.js';
import { authenticateUser as authenticate } from '#middlewares/auth.js';

const createFilesRoutes = app => {
  app.post('/files/read_signed_url', [authenticate], createReadSignedUrl);
  app.post('/files/write_signed_url', [], createWriteSignedUrl);

  app.post('/files/csv', [], downloadCsv);
};

export default createFilesRoutes;
