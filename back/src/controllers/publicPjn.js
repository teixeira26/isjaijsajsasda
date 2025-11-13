import axios from 'axios';

import { catchRequest, endRequest } from '../helpers/request.js';
import { markFileAsFavorite } from '../interactors/pjn/favoriteFiles.js';
import { getSearchResponseMessage } from '../interactors/pjn/publicFiles.js';
import LegalCase from '../models/cases.js';
import { composePromises } from '../utils/promises.js';

import { logger } from '#logger';

import Workspace, { getPublicCredentials } from '#models/workspaces.js';
import { findEntityByIdAndUpdate } from '#utils/entity.js';
import { userPusherChannel, pusherClient, workspacePusherChannel } from '#services/pusher.js';
import { PJN_PUSHER_PUBLIC_SEARCH_EVENT, PJN_PUSHER_IMPORT_EVENTS } from '#constants/pjn/files.js';
import { CASE_SEARCH_RESULTS } from '#constants/cases.js';
import Credential from '#models/systemCredential.js';

// Mapeo de códigos de jurisdicción a números
const JURISDICTION_CODE_TO_NUMBER = {
  'CSJ': '0',
  'CIV': '1',
  'CAF': '2',
  'CCF': '3',
  'CNE': '4',
  'CSS': '5',
  'CPE': '6',
  'CNT': '7',
  'CFP': '8',
  'CCC': '9',
  'COM': '10',
  'CPF': '11',
  'CPN': '12',
  'FBB': '13',
  'FCR': '14',
  'FCB': '15',
  'FCT': '16',
  'FGR': '17',
  'FLP': '18',
  'FMP': '19',
  'FMZ': '20',
  'FPO': '21',
  'FPA': '22',
  'FRE': '23',
  'FSA': '24',
  'FRO': '25',
  'FSM': '26',
  'FTU': '27'
};

const JURISDICTION_NUMBER_TO_CODE = Object.fromEntries(
  Object.entries(JURISDICTION_CODE_TO_NUMBER).map(([code, number]) => [number, code])
);

// Nueva función para delegar la adición de expediente público a Python
const schedulePublicAddWithPython = async (legalCase, user, credential = null) => {
  try {
    console.log('🔧 schedulePublicAddWithPython - Debug values:');
    console.log('- legalCase:', JSON.stringify(legalCase, null, 2));
    console.log('- user.id:', user.id);
    console.log('- user.workspace:', user.workspace);
    console.log('- credential:', credential?.id || 'none');
    
    // 1. Obtener expediente y jurisdicción desde legalCase
    const expediente = legalCase.caseType?.typeFields?.number || legalCase.expediente;
    const jurisdiccionCode = legalCase.caseType?.typeFields?.jurisdiction || legalCase.jurisdiccion;
    
    if (!expediente || !jurisdiccionCode) {
      throw new Error('Missing expediente or jurisdiccion data');
    }

    // 2. Transformar expediente "35555/2007" a number y year separados
    const expedienteParts = expediente.split('/');
    if (expedienteParts.length !== 2) {
      throw new Error(`Invalid expediente format: ${expediente}. Expected format: number/year`);
    }
    
    const number = expedienteParts[0];
    const year = expedienteParts[1];

    // 3. Mapear código de jurisdicción a número
    let jurisdictionNumber = JURISDICTION_CODE_TO_NUMBER[jurisdiccionCode];
    if (!jurisdictionNumber) {
      jurisdictionNumber = Object.values(JURISDICTION_CODE_TO_NUMBER).includes(jurisdiccionCode) ? jurisdiccionCode : null;
    }
    if (!jurisdictionNumber) {
      throw new Error(`Invalid jurisdiction code: ${jurisdiccionCode}. Valid codes: ${Object.keys(JURISDICTION_CODE_TO_NUMBER).join(', ')}`);
    }

    // 4. Obtener el username desde la credencial si existe
    let username = null;
    if (credential) {
      username = credential.credentialType?.typeFields?.username || null;
    } else {
      // Si no hay credencial, obtener una credencial del workspace
      const workspace = await Workspace.findById(user.workspace).populate('credentials');
      if (workspace && workspace.credentials && workspace.credentials.length > 0) {
        const firstCredential = workspace.credentials[0];
        username = firstCredential?.credentialType?.typeFields?.username || null;
      }
    }

    // 5. Preparar payload para Python con el formato que espera el servicio
    const payload = {
      jurisdiction: jurisdictionNumber,       // Número de jurisdicción como string
      number: number.toString(),              // Número del expediente
      year: year.toString(),                  // Año del expediente
      username: username,                     // Username desde credencial
      workspace_id: user.workspace ? user.workspace.toString() : null,  // workspaceId del usuario logueado
      user_id: user.id ? user.id.toString() : null,  // ← NUEVO: userId real para notificaciones
      case_id: legalCase.id ? legalCase.id.toString() : null  // ← ID del caso ya creado en Node.js
    };
    
    console.log('🔧 Payload to Python:', JSON.stringify(payload, null, 2));
    console.log('🔧 Jurisdiction mapping:', `${jurisdiccionCode} -> ${jurisdictionNumber}`);

    // 6. Llamar al servicio Python
    const response = await axios.post(`${process.env.PYTHON_SCRAPPER_URL}/public/add`, payload, {
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': process.env.PYTHON_SERVICE_TOKEN || 'default-key'
      }
    });

    return response.data;
  } catch (error) {
    const errorMessage = error.response?.data
      ? `Python service responded with status ${error.response.status}: ${JSON.stringify(
          error.response.data
        )}`
      : error.message;
    
    logger.error({ error: errorMessage }, 'Error calling Python public add service');
    throw new Error(errorMessage);
  }
};

// Nueva función para actualizaciones incrementales de expedientes públicos
const schedulePublicUpdateIncrementalWithPython = async (legalCase, user) => {
  try {
    console.log('🔄 schedulePublicUpdateIncrementalWithPython - Debug values:');
    console.log('- legalCase.id:', legalCase.id);
    console.log('- user.id:', user.id);
    console.log('- user.workspace:', user.workspace);
    
    // 1. Obtener expediente y jurisdicción desde legalCase
    const expediente = legalCase.caseType?.typeFields?.number;
    const jurisdiccionCode = legalCase.caseType?.typeFields?.jurisdiction;
    
    if (!expediente || !jurisdiccionCode) {
      throw new Error('Missing expediente or jurisdiccion data');
    }

    // 2. Transformar expediente "35555/2007" a number y year separados
    const expedienteParts = expediente.split('/');
    if (expedienteParts.length !== 2) {
      throw new Error(`Invalid expediente format: ${expediente}. Expected format: number/year`);
    }
    
    const number = expedienteParts[0];
    const year = expedienteParts[1];

    // 3. Mapear código de jurisdicción a número
    let jurisdictionNumber = JURISDICTION_CODE_TO_NUMBER[jurisdiccionCode];
    if (!jurisdictionNumber) {
      jurisdictionNumber = Object.values(JURISDICTION_CODE_TO_NUMBER).includes(jurisdiccionCode) ? jurisdiccionCode : null;
    }
    if (!jurisdictionNumber) {
      throw new Error(`Invalid jurisdiction code: ${jurisdiccionCode}`);
    }

    // 4. Preparar payload para actualización incremental
    const payload = {
      jurisdiction: jurisdictionNumber,
      number: number.toString(),
      year: year.toString(),
      workspace_id: user.workspace ? user.workspace.toString() : null,
      user_id: user.id ? user.id.toString() : null,
      case_id: legalCase.id.toString(),
      incremental: true  // Flag para indicar actualización incremental
    };
    
    console.log('🔄 Incremental update payload to Python:', JSON.stringify(payload, null, 2));

    // 5. Llamar al servicio Python para actualización incremental
    const response = await axios.post(`${process.env.PYTHON_SCRAPPER_URL}/public/add`, payload, {
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': process.env.PYTHON_SERVICE_TOKEN || 'default-key'
      }
    });

    return response.data;
  } catch (error) {
    const errorMessage = error.response?.data
      ? `Python service responded with status ${error.response.status}: ${JSON.stringify(error.response.data)}`
      : error.message;
    
    logger.error({ error: errorMessage }, 'Error calling Python public incremental update service');
    throw new Error(errorMessage);
  }
};

// Nueva función para delegar la búsqueda pública a Python
const schedulePublicSearchWithPython = async (number, year, jurisdiction, user, credential = null) => {
  try {
    // 1. Obtener el username desde la credencial si existe
    let username = null;
    if (credential) {
      username = credential.credentialType?.typeFields?.username || null;
    } else {
      // Si no hay credencial, obtener una credencial del workspace
      const workspace = await Workspace.findById(user.workspace).populate('credentials');
      if (workspace && workspace.credentials && workspace.credentials.length > 0) {
        const firstCredential = workspace.credentials[0];
        username = firstCredential?.credentialType?.typeFields?.username || null;
      }
    }

    // 2. Preparar payload para Python con el formato que espera el servicio
    const payload = {
      number: number.toString(),
      year: year.toString(),
      jurisdiction: jurisdiction.toString(),
      username: username,                     // Username desde credencial
      workspace_id: user.workspace ? user.workspace.toString() : null,  // workspaceId del usuario logueado
      user_id: user.id ? user.id.toString() : null  // ← NUEVO: userId real para notificaciones
    };

    console.log('🔧 schedulePublicSearchWithPython - Debug values:');
    console.log('- user:', JSON.stringify(user, null, 2));
    console.log('- user.id:', user.id);
    console.log('- user.workspace:', user.workspace);
    console.log('🔧 Search Payload to Python:', JSON.stringify(payload, null, 2));
    console.log('🔧 Python URL:', `${process.env.PYTHON_SCRAPPER_URL}/public/search`);
    console.log('🔧 Backend will receive notifications at:', `${process.env.FRONTEND_URL?.replace('3000', '8080') || 'http://localhost:8080'}/api/python/public-search-notification`);

    // 3. Llamar al servicio Python
    const response = await axios.post(`${process.env.PYTHON_SCRAPPER_URL}/public/search`, payload, {
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': process.env.PYTHON_SERVICE_TOKEN || 'default-key'
      }
    });

    return response.data;
  } catch (error) {
    // Si falla la llamada a Python, enviar error via Pusher
    const errorMessage = error.response?.data
      ? `Python service responded with status ${error.response.status}: ${JSON.stringify(
          error.response.data
        )}`
      : error.message;

    await pusherClient.trigger(userPusherChannel(user), PJN_PUSHER_PUBLIC_SEARCH_EVENT, {
      resultStatus: CASE_SEARCH_RESULTS.NOT_FOUND,
      searchValue: { number, year, jurisdiction },
      error: errorMessage
    });
    throw new Error(errorMessage);
  }
};

export const searchPublicPjnFile = ({ body: { number, year, jurisdiction }, user }, res) =>
  composePromises([
    () => Workspace.findById(user.workspace).populate('credentials'),
    workspace => {
      // Obtener primera credencial del workspace para búsqueda pública
      const credential = workspace?.credentials?.[0] || null;
      return schedulePublicSearchWithPython(number, year, jurisdiction, user, credential);
    },
    pythonResponse => {
      // Procesar respuesta de Python y enviar notificación Pusher
      if (pythonResponse.success && pythonResponse.data.found) {
        // Éxito - expediente encontrado
        console.log('pythonResponse', pythonResponse.data);
        pusherClient.trigger(userPusherChannel(user), PJN_PUSHER_PUBLIC_SEARCH_EVENT, {
          pjnFile: {
            id: pythonResponse.data.case_id,
            isPublic: true,
            isImported: false,
            isArchived: false,
            cover: pythonResponse.data.cover, // ← Directamente aquí
            status: pythonResponse.data.status, // ← Directamente aquí
            notesImported: false,
            actionsImported: false,
            lastAction: pythonResponse.data.scraped_data?.last_action
          },
          searchValue: { number, year, jurisdiction },
          resultStatus: CASE_SEARCH_RESULTS.PUBLIC
        });
      } else if (pythonResponse.success && !pythonResponse.data.found) {
        // No encontrado
        pusherClient.trigger(userPusherChannel(user), PJN_PUSHER_PUBLIC_SEARCH_EVENT, {
          resultStatus: CASE_SEARCH_RESULTS.NOT_FOUND,
          searchValue: { number, year, jurisdiction }
        });
      } else {
        // Error
        pusherClient.trigger(userPusherChannel(user), PJN_PUSHER_PUBLIC_SEARCH_EVENT, {
          resultStatus: CASE_SEARCH_RESULTS.NOT_FOUND,
          searchValue: { number, year, jurisdiction },
          error: pythonResponse.error || 'Unknown error'
        });
      }
      return Promise.resolve();
    },
    () =>
      endRequest({
        response: getSearchResponseMessage(number, year, jurisdiction),
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error searching public file with Python service',
      internalCode: '1142'
    })
  );

export const addPublicPJNFile = ({ params: { id }, body, user }, res) => {
  console.log('addPublicPJNFile called with:');
  console.log('- id:', id);
  console.log('- body:', JSON.stringify(body, null, 2));
  console.log('- user:', user.id);
  // Manejar caso cuando id es null - el expediente no existe en BD
  if (id === 'null' || !id) {
    if (!body || !body.expediente || !body.jurisdiccion) {
      return catchRequest({
        err: new Error('Missing required data for creating public file'),
        res,
        message: 'Missing expediente and jurisdiccion data',
        internalCode: '1147'
      });
    }

    // Crear un objeto temporal con los datos del body para llamar a Python
    const tempLegalCase = {
      id: null,
      caseType: {
        typeFields: {
          number: body.expediente,
          jurisdiction: body.jurisdiccion,
          cover: body.cover,
          status: body.status
        }
      }
    };

    // Crear caso inmediatamente en BD
    // Filtrar valores N/A que vienen de Python cuando no encuentra datos
    console.log('🔍 [BACKEND] Body recibido:', JSON.stringify(body, null, 2));
    const validCover = body.cover && body.cover !== 'N/A' ? body.cover : 'Consulta Pública';
    const validStatus = body.status && body.status !== 'N/A' ? body.status : undefined;
    console.log('🔍 [BACKEND] Valores filtrados - cover:', validCover, 'status:', validStatus);

    const typeFields = {
      number: body.expediente,
      jurisdiction: body.jurisdiccion,
      cover: validCover,
      notesImported: false,
      actionsImported: false,
      isPublicSearch: true,
      publicSearchDate: new Date()
    };

    // Solo agregar status si tiene un valor válido (no N/A)
    if (validStatus) {
      typeFields.status = validStatus;
    }

    console.log('🔍 [BACKEND] typeFields final:', JSON.stringify(typeFields, null, 2));

    const newCase = new LegalCase({
      caseType: {
        type: 'pjnFile',
        typeFields
      },
      credentials: [],
      createdBy: user.id,
      workspace: user.workspace,
      isImported: false,
      isArchived: false,
      importState: 'loading'  // Agregar estado de importación
    });

    console.log('🔍 [BACKEND] newCase creado, intentando guardar...');

    return composePromises([
      () => newCase.save(),
      (savedCase) => {
        // Agregar a workspace
        return Workspace.findByIdAndUpdate(
          user.workspace,
          { $addToSet: { publicCases: savedCase._id, pendingCases: savedCase._id } },
          { new: true }
        ).then(() => savedCase);
      },
      (savedCase) => {
        // Enviar evento import-file-start al workspace channel (como expedientes privados)
        const workspaceChannel = workspacePusherChannel({ id: user.workspace });
        pusherClient.trigger(workspaceChannel, PJN_PUSHER_IMPORT_EVENTS.START, {
          pjnFile: savedCase._id.toString()
        });

        logger.info({ fileId: savedCase._id.toString(), workspaceChannel }, 'Sent import-file-start event for public file');

        // Iniciar scraping en background (sin esperar)
        const credential = null; // Para casos públicos
        schedulePublicAddWithPython(tempLegalCase, user, credential)
          .catch(error => {
            logger.warn({ error: error.message }, 'Background scraping failed');
            // En caso de error, enviar evento de fallo
            pusherClient.trigger(workspaceChannel, PJN_PUSHER_IMPORT_EVENTS.ERROR, {
              pjnFile: savedCase._id.toString(),
              fileNotFound: false
            });
          });

        return savedCase;
      },
      (savedCase) => endRequest({
        response: {
          success: true,
          caseId: savedCase._id.toString(),
          message: 'Public file added successfully'
        },
        code: 200,
        res
      })
    ])().catch(err =>
      catchRequest({
        err,
        res,
        message: 'Error creating public file',
        internalCode: '1148'
      })
    );
  }

  // Caso normal: el expediente ya existe en la BD
  return composePromises([
    () => Workspace.findByIdAndUpdate(user.workspace, { $addToSet: { publicCases: id } }, { new: true }),
    workspace =>
      findEntityByIdAndUpdate({ id }, { isArchived: false }, LegalCase, true).then(legalCase => [
        legalCase,
        workspace
      ]),
    ([legalCase, workspace]) => {
      // Enviar evento import-file-start al workspace channel
      const workspaceChannel = workspacePusherChannel({ id: user.workspace });
      pusherClient.trigger(workspaceChannel, PJN_PUSHER_IMPORT_EVENTS.START, {
        pjnFile: legalCase.id
      });

      logger.info({ fileId: legalCase.id, workspaceChannel }, 'Sent import-file-start event for existing public file');

      // Obtener credencial pública para enviar al servicio Python
      const credential = getPublicCredentials(workspace, legalCase.credentials)[0];

      // Llamar al servicio Python para agregar el expediente público
      return schedulePublicAddWithPython(legalCase, user, credential)
        .then(pythonResponse => {
          logger.info({ pythonResponse }, 'Python public add response received');

          // El scrapper Python enviará una notificación cuando termine
          console.log('🔧 [BACKEND] Python service acknowledged. Waiting for scraping completion notification...');

          return Promise.resolve();
        })
        .catch(error => {
          logger.warn({ error: error.message }, 'Python public add service failed');
          // Enviar evento de error
          pusherClient.trigger(workspaceChannel, PJN_PUSHER_IMPORT_EVENTS.ERROR, {
            pjnFile: legalCase.id,
            fileNotFound: false
          });
          return Promise.resolve();
        });
    },
    () =>
      endRequest({
        response: 'Public file scheduled for import successfully',
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error adding public file',
      internalCode: '1145'
    })
  );
};

// Manejador para notificaciones de búsqueda pública de Python
const handlePythonNotification = async (body, res) => {
  const { userId, workspaceId, searchValue, status, data, error } = body;

  logger.info({ userId, workspaceId, searchValue, status }, 'Python public search notification received');

  if (!userId || !workspaceId || !searchValue || !status) {
    const errorMsg = 'Missing required fields: userId, workspaceId, searchValue, status';
    logger.error({ received: { userId, workspaceId, searchValue, status } }, errorMsg);
    return res.status(400).json({ error: errorMsg, received: { userId, workspaceId, searchValue, status } });
  }

  // Ahora userId debería ser siempre un ID real de usuario (no workspace-xxx)
  const user = { id: userId, workspace: workspaceId };
  const pusherChannel = userPusherChannel(user);
  
  console.log('🔧 PUSHER DEBUG:');
  console.log('🔧 userId (should be real user ID now):', userId);
  console.log('🔧 workspaceId:', workspaceId);
  console.log('🔧 pusherChannel:', pusherChannel);
  
  logger.info({ status, pusherChannel, userId }, 'Processing Python public search notification');

  const eventMap = {
    SUCCESS: () => ({
      pjnFile: data.pjnFile,
      searchValue,
      resultStatus: data.resultStatus || CASE_SEARCH_RESULTS.PUBLIC
    }),
    NOT_FOUND: () => ({
      resultStatus: CASE_SEARCH_RESULTS.NOT_FOUND,
      searchValue
    }),
    ERROR: () => ({
      resultStatus: CASE_SEARCH_RESULTS.NOT_FOUND,
      searchValue,
      error: error || 'Search failed'
    })
  };

  const eventData = eventMap[status];
  if (!eventData) {
    logger.error({ status }, 'Invalid status received');
    return res.status(400).json({ error: `Invalid status: ${status}` });
  }

  console.log('🔧 SENDING PUSHER EVENT TO:', pusherChannel);
  console.log('🔧 EVENT NAME:', PJN_PUSHER_PUBLIC_SEARCH_EVENT);
  console.log('🔧 EVENT DATA:', JSON.stringify(eventData(), null, 2));
  
  await pusherClient.trigger(pusherChannel, PJN_PUSHER_PUBLIC_SEARCH_EVENT, eventData());
  logger.info({ status }, 'Python public search notification processed successfully');

  return endRequest({
    response: { success: true, message: `Public search notification ${status} processed` },
    code: 200,
    res
  });
};

// Nuevo manejador para notificaciones de búsqueda pública de Python
export const handlePythonPublicNotification = async ({ body }, res) => {
  try {
    return await handlePythonNotification(body, res);
  } catch (err) {
    logger.error({ err }, 'Error handling Python public search notification');
    return catchRequest({
      err,
      res,
      message: 'Error handling Python public search notification',
      internalCode: '1146'
    });
  }
};

// Manejador para notificaciones de adición de expediente público de Python
export const handlePythonPublicAddNotification = async ({ body }, res) => {
  try {
    console.log('🔔 [BACKEND] ===== PYTHON PUBLIC ADD NOTIFICATION RECEIVED =====');
    console.log('🔔 [BACKEND] Full body:', JSON.stringify(body, null, 2));

    const { userId, workspaceId, caseId, status, error, lastActionPdfUrl, assignees } = body;

    logger.info({ userId, workspaceId, caseId, status }, 'Python public add notification received');

    if (!userId || !workspaceId || !caseId || !status) {
      const errorMsg = 'Missing required fields: userId, workspaceId, caseId, status';
      logger.error({ received: { userId, workspaceId, caseId, status } }, errorMsg);
      return res.status(400).json({ error: errorMsg, received: { userId, workspaceId, caseId, status } });
    }

    const workspaceChannel = workspacePusherChannel({ id: workspaceId });

    logger.info({ status, workspaceChannel, userId, caseId }, 'Processing Python public add notification');

    if (status === 'SUCCESS') {
      // Actualizar workspace: agregar a importedCases, remover de pendingCases, mantener en publicCases
      await Workspace.updateOne(
        { _id: workspaceId },
        {
          $pull: { pendingCases: caseId },
          $addToSet: { importedCases: caseId, publicCases: caseId }
        }
      );
      logger.info({ caseId, workspaceId }, 'Workspace updated: added to importedCases and publicCases');

      // Enviar evento import-file-end cuando el scraping termina exitosamente (como expedientes privados)
      console.log('🔧 [BACKEND] Sending import-file-end after scraping completion');
      console.log('🔧 [BACKEND] Channel:', workspaceChannel);
      console.log('🔧 [BACKEND] Event:', PJN_PUSHER_IMPORT_EVENTS.END);
      console.log('🔧 [BACKEND] Data:', { pjnFile: caseId, lastActionPdfUrl, assignees });
      await pusherClient.trigger(workspaceChannel, PJN_PUSHER_IMPORT_EVENTS.END, {
        pjnFile: caseId,
        lastActionPdfUrl: lastActionPdfUrl || null,
        assignees: assignees || []
      });
      logger.info({ caseId, workspaceChannel }, 'Import file end event sent successfully');
    } else if (status === 'ERROR') {
      // Enviar notificación de error
      logger.error({ error, caseId }, 'Python scraping failed for public add');
      await pusherClient.trigger(workspaceChannel, PJN_PUSHER_IMPORT_EVENTS.ERROR, {
        pjnFile: caseId,
        fileNotFound: false
      });
    }

    return endRequest({
      response: { success: true, message: `Public add notification ${status} processed` },
      code: 200,
      res
    });
  } catch (err) {
    logger.error({ err }, 'Error handling Python public add notification');
    return catchRequest({
      err,
      res,
      message: 'Error handling Python public add notification',
      internalCode: '1149'
    });
  }
};

// Nuevo endpoint para actualizar TODOS los expedientes públicos del workspace
export const updateAllPublicPJNFiles = ({ user }, res) => {
  console.log('🔄 updateAllPublicPJNFiles called for workspace:', user.workspace);

  return composePromises([
    // 1. Buscar workspace con casos públicos
    () => Workspace.findById(user.workspace).populate('publicCases'),

    (workspace) => {
      if (!workspace || !workspace.publicCases || workspace.publicCases.length === 0) {
        return endRequest({
          response: {
            success: true,
            message: 'No public cases found in workspace',
            totalCases: 0,
            updatedCases: []
          },
          code: 200,
          res
        });
      }

      // Filtrar solo casos públicos importados (con isPublicSearch: true)
      const publicCases = workspace.publicCases.filter(
        legalCase => legalCase?.caseType?.typeFields?.isPublicSearch === true
      );

      if (publicCases.length === 0) {
        return endRequest({
          response: {
            success: true,
            message: 'No public cases to update',
            totalCases: 0,
            updatedCases: []
          },
          code: 200,
          res
        });
      }

      console.log(`📋 Encontrados ${publicCases.length} expedientes públicos para actualizar`);

      // 2. Actualizar cada caso uno por uno (en background)
      const updatePromises = publicCases.map(async (legalCase, index) => {
        try {
          // Pequeño delay entre cada actualización para no saturar
          await new Promise(resolve => setTimeout(resolve, index * 2000));

          console.log(`🔄 Actualizando expediente ${index + 1}/${publicCases.length}:`, {
            id: legalCase.id,
            number: legalCase.caseType.typeFields.number,
            jurisdiction: legalCase.caseType.typeFields.jurisdiction
          });

          // Actualizar estado a loading
          await findEntityByIdAndUpdate(
            { id: legalCase.id },
            { importState: 'loading' },
            LegalCase,
            true
          );

          // Enviar evento import-file-start
          const workspaceChannel = workspacePusherChannel({ id: user.workspace });
          await pusherClient.trigger(workspaceChannel, PJN_PUSHER_IMPORT_EVENTS.START, {
            pjnFile: legalCase.id
          });

          logger.info({ fileId: legalCase.id, workspaceChannel }, 'Sent import-file-start event for public file update');

          // Llamar a Python para actualizar incrementalmente
          await schedulePublicUpdateIncrementalWithPython(legalCase, user);

          return {
            id: legalCase.id,
            number: legalCase.caseType.typeFields.number,
            status: 'scheduled'
          };
        } catch (error) {
          logger.error({ error: error.message, caseId: legalCase.id }, 'Error scheduling public case update');

          // Enviar evento de error
          const workspaceChannel = workspacePusherChannel({ id: user.workspace });
          await pusherClient.trigger(workspaceChannel, PJN_PUSHER_IMPORT_EVENTS.ERROR, {
            pjnFile: legalCase.id,
            fileNotFound: false
          });

          return {
            id: legalCase.id,
            number: legalCase.caseType.typeFields.number,
            status: 'error',
            error: error.message
          };
        }
      });

      // Ejecutar todas las actualizaciones en background
      Promise.all(updatePromises)
        .then(results => {
          const successCount = results.filter(r => r.status === 'scheduled').length;
          const errorCount = results.filter(r => r.status === 'error').length;

          logger.info({
            totalCases: publicCases.length,
            successCount,
            errorCount
          }, 'Public cases update batch completed');
        })
        .catch(err => {
          logger.error({ err }, 'Error in public cases update batch');
        });

      // Responder inmediatamente sin esperar
      return endRequest({
        response: {
          success: true,
          message: `Update scheduled for ${publicCases.length} public cases`,
          totalCases: publicCases.length,
          casesScheduled: publicCases.map(c => ({
            id: c.id,
            number: c.caseType.typeFields.number,
            jurisdiction: c.caseType.typeFields.jurisdiction
          }))
        },
        code: 200,
        res
      });
    }
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error updating public files',
      internalCode: '1150'
    })
  );
};
