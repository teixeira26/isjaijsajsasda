import axios from 'axios';

import { SYSTEM_AUTHENTICATION } from '#constants/credentials.js';
import { catchRequest, endRequest } from '#helpers/request.js';
import { mapCredential } from '#mappers/credentials.js';
import {
  createCredentialIfNotExists,
  deleteCredentialById,
  updateUserAndWorkspace
} from '#interactors/credentials.js';
import Credential from '#models/systemCredential.js';
import { composePromises } from '#utils/promises.js';
import { getDeleteCredentialValidations } from '#validations/credentials.js';
import { validateEntity } from '#validations/entities.js';
import { updateUserCredential } from '#interactors/pjn/pjn.js';

// Función para llamar al servicio de scraping Python TODO: create in be new service to specific credencial
const callPythonScraperService = async () => {
  try {
    console.log('🚀 Iniciando llamada al servicio de scraping Python...');

    const response = await axios.post(
      `${process.env.PYTHON_SCRAPPER_URL}/scraper/start`,
      {
        mode: 'basic',
        max_pages: 1000,
        skip_pdfs: false,
        processing_timeout: 30,
        max_expedientes: 0,
        verbose: false
      },
      {
        headers: {
          accept: 'application/json',
          'X-API-Key': process.env.PYTHON_SERVICE_TOKEN,
          'Content-Type': 'application/json'
        },
        // 30 segundos timeout
        timeout: 30000
      }
    );

    console.log('✅ Servicio de scraping iniciado exitosamente:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Error al llamar al servicio de scraping Python:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    // No lanzamos el error para que no afecte el flujo principal
    return null;
  }
};

export const createCredential = ({ body: { systemType, ...credentials }, user }, res) =>
  composePromises([
    SYSTEM_AUTHENTICATION[systemType](credentials),
    () => createCredentialIfNotExists({ systemType, credentials, user }),
    credential => updateUserCredential(user, credential?.id).then(() => credential),
    credential => updateUserAndWorkspace(user, credential),
    credential => {
      // Llamar al servicio de scraping Python de manera asíncrona
      // No esperamos la respuesta para no bloquear el flujo principal
      callPythonScraperService().catch(err => {
        console.error('Error en llamada asíncrona al scraper:', err);
      });

      return endRequest({
        response: {
          message: `${systemType} authenticated`,
          location: `/credentials/${credential?.id}`
        },
        code: 201,
        res
      });
    }
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: `Error authenticating ${systemType}`,
      internalCode: '1132'
    })
  );

export const getCredentials = ({ user }, res) =>
  composePromises([
    () => Credential.find({ $or: [{ lawyer: user?.id }, { lawyers: user?.id }] }),
    credentials =>
      endRequest({
        response: credentials.map(mapCredential),
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error getting credentials',
      internalCode: '1133'
    })
  );

export const deleteCredentials = ({ params: { id }, user }, res) =>
  composePromises([
    () => Credential.findById(id),
    credential => validateEntity(credential, getDeleteCredentialValidations(user, id)),
    () => deleteCredentialById(id, user),
    () => endRequest({ response: { message: 'Credential deleted successfully' }, code: 200, res })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error deleting credential',
      internalCode: '1135'
    })
  );
