import { timingSafeEqual } from 'crypto';

import { invalidApiKey } from '../errors.js';

import { catchRequest } from '#helpers/request.js';

// Middleware original - mantener funcionando como antes
const apiKeyMiddleware = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey) {
    return catchRequest({ err: invalidApiKey('9000'), res });
  }
  if (!timingSafeEqual(Buffer.from(apiKey), Buffer.from(process.env.API_KEY))) {
    return catchRequest({ err: invalidApiKey('9000'), res });
  }
  return next();
};

// Middleware específico para Python - usa variable de entorno específica
export const pythonApiKeyMiddleware = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  const expectedKey = process.env.PYTHON_SCRAPPER_X_KEY_TOKEN;
  
  console.log('🐍 [PYTHON API KEY] Received:', apiKey || 'null');
  console.log('🐍 [PYTHON API KEY] Expected from env:', expectedKey ? `${expectedKey.substring(0, 10)}...` : 'null');
  
  if (!expectedKey) {
    console.log('❌ [PYTHON API KEY] PYTHON_SCRAPPER_X_KEY_TOKEN not configured in environment');
    return res.status(500).json({ error: 'Python API key not configured' });
  }
  
  if (!apiKey) {
    console.log('❌ [PYTHON API KEY] No API key provided');
    return res.status(401).json({ error: 'API key required' });
  }
  
  if (apiKey !== expectedKey) {
    console.log('❌ [PYTHON API KEY] Invalid key');
    return res.status(401).json({ error: 'Invalid API key' });
  }
  
  console.log('✅ [PYTHON API KEY] Valid - Python authenticated');
  return next();
};

export default apiKeyMiddleware;
