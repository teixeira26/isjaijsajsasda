import scraperHealth from '#controllers/scraperHealth.js';

const createScraperHealthRoutes = app => {
  app.get('/scraper_health', [], scraperHealth);
};

export default createScraperHealthRoutes;
