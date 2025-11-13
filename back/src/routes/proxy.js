import { proxyDownload } from '#controllers/proxyDownload.js';
import mongoQueries from '#middlewares/mongo_queries.js';

const createProxyRoutes = app => {
  app.get('/proxyDownload/:id/*', [mongoQueries], proxyDownload);
};

export default createProxyRoutes;
