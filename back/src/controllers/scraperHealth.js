import axios from 'axios';

import { endRequest } from '#helpers/request.js';

export default async (_, res) => {
  try {
    const pythonServiceUrl = process.env.PYTHON_SCRAPPER_URL;

    if (!pythonServiceUrl) {
      return endRequest({
        response: { isHealthy: false, error: 'Python service URL not configured' },
        code: 200,
        res
      });
    }

    // Hacer petición al health check del servicio Python
    const response = await axios.get(`${pythonServiceUrl}/health`, {
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': process.env.PYTHON_SERVICE_TOKEN || 'default-key'
      },
      // Timeout de 5 segundos para evitar esperas largas
      timeout: 5000
    });

    const isHealthy = response.status === 200;

    return endRequest({
      response: { isHealthy },
      code: 200,
      res
    });
  } catch (error) {
    // Si hay error en la petición, considerar el servicio como no saludable
    return endRequest({
      response: { isHealthy: false, error: error.message },
      code: 200,
      res
    });
  }
};
