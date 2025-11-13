import { buildPaginatedQuery, buildPaginatedQueryWithOr } from '#helpers/mongo.js';
import { callEndRequest, catchRequest, endRequest } from '#helpers/request.js';
import { requestStartsByGettingFavoritePjnFilePage } from '#interactors/pjn/favoriteFiles.js';
import { scheduleImportPJNFile } from '#interactors/pjn/fileDetail.js';
import { triggerWorkspacePusherEvent } from '#services/pusher.js';
import { PJN_PUSHER_IMPORT_EVENTS } from '#constants/pjn/files.js';
import mongoose from 'mongoose';

import {
  deleteLegalCaseFromWorkspace,
  downloadMissingActionPDFs,
  getAllAssignmentsAndLastActionPDF,
  importMissingPJNFileInfo,
  importPJNFiles,
  requestStartsByGettingPjnFilePage,
  updateAllLawyersFilesAndNotifications,
  updateMissingActions,
  validateLeaveNote
} from '#interactors/pjn/files.js';
import { sendLeaveNotePusherNotification } from '#interactors/pjn/notes.js';
import { filterAssignmentKeys, mapCaseTypeFields, mapLegalCase } from '#mappers/legalCases.js';
import { mapPjnFileDetail } from '#mappers/pjn/files.js';
import Assignment, { getAssignment, getAssignments } from '#models/assignment.js';
import LegalCase from '#models/cases.js';
import Credential from '#models/systemCredential.js';
import Workspace, { getRelatedCredentials } from '#models/workspaces.js';
import { findEntityByIdAndUpdate } from '#utils/entity.js';
import { findOneEntityAndUpdate } from '#utils/mongoose.js';
import { composePromises } from '#utils/promises.js';
import { validateEntity } from '#validations/entities.js';
import { getLegalCaseUpdateValidations } from '#validations/legalCases.js';
const forceArray = arr => {
  if (Array.isArray(arr)) return arr;
  if (!arr) return [];
  if (typeof arr === 'object') return Object.values(arr);
  return [arr];
};
export const getLegalCases = async ({ query, user }, res) => {
  const {
    caseType,
    filterByFavorites,
    filterByAssigned,
    limit,
    offset,
    ...otherQueryParams
  } = query;

  const workspace = await Workspace.findById(user.workspace);
  const assignedLegalCases = filterByAssigned
    ? (await getAssignments(user, workspace)).map(({ legalCase }) => legalCase.id)
    : [];
  const favoriteCasesFilter = filterByFavorites
    ? user.role.roleFields.favoriteCases || []
    : [];
  const filteredIds = [...favoriteCasesFilter, ...assignedLegalCases];
  const toObjectId = id => (typeof id === 'string' ? new mongoose.Types.ObjectId(id) : id);

  const credentialIds = forceArray(workspace.credentials).map(toObjectId).filter(Boolean);
  const publicCaseIds = forceArray(workspace.publicCases).map(toObjectId).filter(Boolean);



  const workspaceCaseIds = [ ...publicCaseIds];

  // Construir condiciones OR
  const orConditions = [];
  
  if (credentialIds.length > 0) {
    orConditions.push({ 'credentials.id': { $in: credentialIds } });
  }
  
  if (workspaceCaseIds.length > 0) {
    orConditions.push({ _id: { $in: workspaceCaseIds } });
  }
  
  // Si no hay condiciones OR, retornar vacío
  if (orConditions.length === 0) {
    return endRequest({
      response: { result: [], total: 0, hasMore: false },
      code: 200,
      res,
    });
  }
  
  return buildPaginatedQueryWithOr({
    Model: LegalCase,
    query: otherQueryParams,
    mongoFilter: {
      'caseType.type': caseType,
      deletedFromWorkspaces: { $nin: [workspace.id] },
      $or: orConditions,
      ...(filteredIds.length && { _id: { $in: filteredIds } })
    },
    initialSort: {'caseType.typeFields.lastAction': -1, _id: -1},
    initialLimit: limit || 200,
    offset: offset && !isNaN(parseInt(offset)) ? parseInt(offset) : 0
  }).then(({ result, total, hasMore }) =>
    composePromises([
      () => Promise.resolve(result),
      getAllAssignmentsAndLastActionPDF(workspace, user, result),
      records => records.map(mapLegalCase(workspace)),
      mappedRecords =>
        endRequest({
          response: { result: mappedRecords, total, hasMore },
          code: 200,
          res,
        }),
    ])().catch(err =>
      catchRequest({
        err,
        message: 'error getting cases',
        internalCode: '1032',
        res,
      })
    )
  );
};

export const importLegalCases = ({ body: { credentialId }, user }, res) =>
  composePromises([
    () => Credential.findById(credentialId),
    credential => !credential?.importedCases && importPJNFiles(user, credentialId)(),
    () => findEntityByIdAndUpdate({ id: credentialId }, { importedCases: true }, Credential),
    callEndRequest({
      response: {
        message: 'PJN files imported successfully'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error importing PJN files',
      internalCode: '1134'
    })
  );

// Nueva función para llamar al servicio Python
const scheduleImportWithPython = async (pjnFileId, user) => {
  try {
    // 1. Enviar notificación SCHEDULED via Pusher
    await triggerWorkspacePusherEvent({ id: user.workspace }, PJN_PUSHER_IMPORT_EVENTS.SCHEDULED, {
      pjnFile: pjnFileId
    });

    // 2. Preparar payload para Python (versión simple)
    const payload = {
      pjnFileId: pjnFileId.toString(),
      userId: user.id.toString(),
      workspaceId: user.workspace.toString()
    };

    // 3. Llamar al servicio Python
    const response = await fetch(process.env.PYTHON_SCRAPPER_URL + '/import-pjn-file', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-API-Key': process.env.PYTHON_SERVICE_TOKEN || 'default-key'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Python service responded with status ${response.status}: ${errorText}`);
    }

    return response.json();
  } catch (error) {
    // Si falla la llamada a Python, enviar error via Pusher
    await triggerWorkspacePusherEvent({ id: user.workspace }, PJN_PUSHER_IMPORT_EVENTS.ERROR, {
      pjnFile: pjnFileId,
      fileNotFound: false
    });
    throw error;
  }
};

const importLegalCaseWith = (id, user, res, internalCode) =>
  composePromises([
    // Cambiar aquí para usar Python en lugar de la función original
    () => scheduleImportWithPython(id, user),
    callEndRequest({
      response: {
        message: 'Scheduled PJN file import successfully!'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error scheduling PJN file import',
      internalCode
    })
  );

export const importLegalCase = ({ params: { id }, user }, res) => importLegalCaseWith(id, user, res, '1136');

export const importLegalCaseInWorkspace = ({ body: { workspace, legalCaseId } }, res) =>
  importLegalCaseWith(legalCaseId, { id: workspace, workspace }, res, '1141');

export const updateMissingLegalCaseActions = ({ body: { id, credentialId, isFavourite } }, res) =>
  composePromises([
    () => LegalCase.findById(id),
    legalCase =>
      updateMissingActions(
        legalCase,
        credentialId,
        isFavourite ? requestStartsByGettingFavoritePjnFilePage : requestStartsByGettingPjnFilePage
      ),
    callEndRequest({
      response: {
        message: 'PJN file actions updated successfully'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error updating PJN file actions',
      internalCode: '1143'
    })
  );

export const downloadMissingPDFs = ({ body: { id, credentialId, isFavourite } }, res) =>
  composePromises([
    () => LegalCase.findById(id),
    legalCase =>
      downloadMissingActionPDFs(
        legalCase,
        credentialId,
        isFavourite ? requestStartsByGettingFavoritePjnFilePage : requestStartsByGettingPjnFilePage
      ),
    callEndRequest({
      response: {
        message: 'PJN file actions missing pdfs downloaded successfully'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error downloading PJN file action PDFs',
      internalCode: '1144'
    })
  );

export const getLegalCaseById = ({ params: { id }, user }, res) =>
  composePromises([
    () => LegalCase.findById(id),
    legalCase =>
      getAssignment(legalCase, user.workspace).then(assignment => ({
        ...legalCase?.toObject?.(),
        assignment: assignment?.toObject?.()
      })),
    legalCase =>
      Workspace.findById(user.workspace).then(workspace => ({
        ...legalCase,
        credentials: getRelatedCredentials(workspace, legalCase.credentials)
      })),
    mapPjnFileDetail,
    legalCase =>
      endRequest({
        response: legalCase,
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error importing PJN file',
      internalCode: '1136'
    })
  );

export const triggerUpdateAllLawyersFilesAndNotifications = (req, res) => {
  console.log('🚀 [TRIGGER] Endpoint called at:', new Date().toISOString());
  
  // Responder inmediatamente
  endRequest({
    response: {
      message: 'Update process started in background'
    },
    code: 200,
    res
  });

  console.log('✅ [TRIGGER] Response sent, starting background process...');
  
  // Ejecutar en background con reporte por email
  (async () => {
    const startTime = new Date();
    let report = {
      lawyersProcessed: 0,
      filesUpdated: 0,
      notificationsSent: 0,
      actionsMarked: 0,
      success: [],
      errors: [],
      startTime,
      endTime: null
    };

    try {
      console.log('🚀 Starting background update process...');
      
      // Contar usuarios antes del proceso
      const User = (await import('#models/users.js')).default;
      const totalUsers = await User.countDocuments();
      report.success.push(`Starting process for ${totalUsers} users`);
      
      const result = await updateAllLawyersFilesAndNotifications();
      
      // Contar resultados después del proceso
      const { PjnAction } = await import('#models/pjn/pjnAction.js');
      const { PjnNotification } = await import('#models/pjn/notifications/notification.js');
      
      const actionsUpdated = await PjnAction.countDocuments({ wasNotified: true });
      const notificationsUpdated = await PjnNotification.countDocuments({ wasNotified: true });
      
      report.lawyersProcessed = totalUsers;
      report.actionsMarked = actionsUpdated;
      report.notificationsSent = notificationsUpdated;
      
      report.success.push('✅ Files and notifications updated for all lawyers');
      report.success.push('✅ Notifications sent to users');
      report.success.push('✅ Actions marked as notified');
      report.success.push('✅ Notifications marked as notified');
      
      if (result) report.success.push(`Process result: ${JSON.stringify(result)}`);
    } catch (err) {
      console.error('❌ Background update failed:', err);
      report.errors.push(`Update failed: ${err.message}`);
      if (err.stack) report.errors.push(`Stack: ${err.stack}`);
    }

    report.endTime = new Date();
    const duration = Math.round((report.endTime - report.startTime) / 1000);

    // Enviar reporte por email usando Mailchimp
    try {
      const mailchimp = (await import('@mailchimp/mailchimp_transactional')).default;
      const client = mailchimp(process.env.MAILCHIMP_API_KEY);
      
      await client.messages.send({
        message: {
          from_email: process.env.MAILCHIMP_EMAIL_FROM || 'noreply@ubuntulaw.com',
          from_name: 'Ubuntu Law System',
          subject: `📊 Update Report - ${report.errors.length ? '❌ FAILED' : '✅ SUCCESS'}`,
          to: [{ email: 'kurosaki.math@gmail.com', type: 'to' }],
          html: `
            <h2>📊 Update All Lawyers Files and Notifications Report</h2>
            <p><strong>Start Time:</strong> ${report.startTime.toISOString()}</p>
            <p><strong>End Time:</strong> ${report.endTime.toISOString()}</p>
            <p><strong>Duration:</strong> ${duration} seconds (${Math.round(duration/60)} minutes)</p>
            
            <h3>📊 Statistics:</h3>
            <ul>
              <li><strong>Lawyers Processed:</strong> ${report.lawyersProcessed}</li>
              <li><strong>Actions Marked as Notified:</strong> ${report.actionsMarked}</li>
              <li><strong>Notifications Sent:</strong> ${report.notificationsSent}</li>
            </ul>
            
            <h3>✅ Success (${report.success.length}):</h3>
            <ul>${report.success.map(s => `<li>${s}</li>`).join('')}</ul>
            
            <h3>❌ Errors (${report.errors.length}):</h3>
            <ul>${report.errors.map(e => `<li>${e}</li>`).join('')}</ul>
            
            <hr>
            <p><small>Generated by Ubuntu Law System at ${new Date().toISOString()}</small></p>
          `
        }
      });
      console.log('📧 Report email sent successfully via Mailchimp');
    } catch (emailErr) {
      console.error('📧 Failed to send report email:', emailErr);
      // Intentar envío de backup con información básica
      try {
        console.log('🔄 Attempting backup email notification...');
        const mailchimp = (await import('@mailchimp/mailchimp_transactional')).default;
        const client = mailchimp(process.env.MAILCHIMP_API_KEY);
        await client.messages.send({
          message: {
            from_email: process.env.MAILCHIMP_EMAIL_FROM || 'noreply@ubuntulaw.com',
            from_name: 'Ubuntu Law System',
            subject: '⚠️ Update Process Completed (Email Error)',
            to: [{ email: 'kurosaki.math@gmail.com', type: 'to' }],
            text: `Update process completed but failed to send detailed report. Duration: ${duration}s. Errors: ${report.errors.length}. Email error: ${emailErr.message}`
          }
        });
      } catch (backupErr) {
        console.error('📧 Backup email also failed:', backupErr);
      }
    }
  })();
};

export const updateLegalCaseById = ({ params: { id }, body, user }, res) =>
  composePromises([
    () => LegalCase.findById(id),
    legalCase => validateEntity(legalCase, getLegalCaseUpdateValidations(id, body, legalCase, user)),
    validatedCase =>
      Promise.all([
        findOneEntityAndUpdate(
          Assignment,
          { legalCase: validatedCase.id, workspace: user.workspace },
          filterAssignmentKeys(mapCaseTypeFields(body))
        ),
        findEntityByIdAndUpdate(validatedCase, body, LegalCase)
      ]),
    callEndRequest({
      response: {
        message: 'Legal case updated successfully'
      },
      code: 201,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error updating user',
      internalCode: '1035'
    })
  );

export const executeUpdateCron = (req, res) =>
  composePromises([
    updateAllLawyersFilesAndNotifications,
    callEndRequest({
      response: {
        message: 'Cron executed successfully'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error updating user',
      internalCode: '1122'
    })
  );

export const leaveNoteById = ({ params: { id }, user }, res) =>
  composePromises([
    () => LegalCase.findById(id),
    validateLeaveNote(id, user),
    () => Workspace.findById(user.workspace),
    workspace =>
      workspace.leaveNoteCases.includes(id)
        ? Workspace.findByIdAndUpdate(workspace.id, { $pull: { leaveNoteCases: id } })
        : Workspace.findByIdAndUpdate(workspace.id, { $addToSet: { leaveNoteCases: id } }),
    () => sendLeaveNotePusherNotification(user.workspace, id),
    () =>
      endRequest({
        response: {
          message: 'Added file to leave notes queue'
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error leaving note',
      internalCode: '1171'
    })
  );

export const importMissingFileInfo = ({ body: { credentialId, pjnFileId, isFavourite } }, res) =>
  composePromises([
    () => LegalCase.findById(pjnFileId),
    pjnFile =>
      importMissingPJNFileInfo(
        pjnFile,
        isFavourite ? requestStartsByGettingFavoritePjnFilePage : requestStartsByGettingPjnFilePage,
        credentialId
      ),
    () =>
      endRequest({
        response: {
          message: 'Imported missing information'
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error importing missing information',
      internalCode: '1172'
    })
  );

export const deleteLegalCase = ({ params: { id }, user }, res) =>
  composePromises([
    () => deleteLegalCaseFromWorkspace(id, user.workspace),
    () =>
      endRequest({
        response: {
          message: 'Deleted legal case'
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error deleting legal case',
      internalCode: '1036'
    })
  );

// Nueva función para manejar notificaciones de Python
export const handlePythonImportNotification = async ({ body }, res) => {
  console.log('🐍 [PYTHON NOTIFICATION] Received request');
  console.log('🐍 [PYTHON NOTIFICATION] Headers:', JSON.stringify(res.req.headers, null, 2));
  console.log('🐍 [PYTHON NOTIFICATION] Body:', JSON.stringify(body, null, 2));
  
  try {
    const { pjnFileId, status, workspaceId, data, error, fileNotFound } = body;

    console.log('🐍 [PYTHON NOTIFICATION] Extracted data:', {
      pjnFileId,
      status,
      workspaceId,
      hasData: !!data,
      hasError: !!error,
      fileNotFound
    });

    if (!pjnFileId || !status || !workspaceId) {
      console.log('❌ [PYTHON NOTIFICATION] Missing required fields');
      return res.status(400).json({ 
        error: 'Missing required fields: pjnFileId, status, workspaceId',
        received: { pjnFileId, status, workspaceId }
      });
    }

    const workspace = { id: workspaceId };
    console.log('🔔 [PYTHON NOTIFICATION] Processing status:', status);

    switch (status) {
      case 'START':
        console.log('🚀 [PYTHON NOTIFICATION] Sending START event');
        await triggerWorkspacePusherEvent(workspace, PJN_PUSHER_IMPORT_EVENTS.START, { 
          pjnFile: pjnFileId 
        });
        break;

      case 'END':
        console.log('✅ [PYTHON NOTIFICATION] Sending END event');
        await triggerWorkspacePusherEvent(workspace, PJN_PUSHER_IMPORT_EVENTS.END, {
          pjnFile: pjnFileId,
          lastActionPdfUrl: data?.lastActionPdfUrl,
          assignees: data?.assignees || []
        });
        break;

      case 'ERROR':
        console.log('❌ [PYTHON NOTIFICATION] Sending ERROR event');
        await triggerWorkspacePusherEvent(workspace, PJN_PUSHER_IMPORT_EVENTS.ERROR, { 
          pjnFile: pjnFileId, 
          fileNotFound: fileNotFound || false
        });
        break;

      default:
        console.log('❓ [PYTHON NOTIFICATION] Invalid status:', status);
        return res.status(400).json({ error: `Invalid status: ${status}` });
    }

    console.log('✅ [PYTHON NOTIFICATION] Notification processed successfully');
    return endRequest({
      response: { success: true, message: `Notification ${status} processed` },
      code: 200,
      res
    });

  } catch (err) {
    console.error('💥 [PYTHON NOTIFICATION] Error:', err);
    return catchRequest({
      err,
      res,
      message: 'Error handling Python import notification',
      internalCode: '1171'
    });
  }
};
