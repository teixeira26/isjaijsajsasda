import { buildAggregation } from '#helpers/mongo.js';
import { callEndRequest, catchRequest, endRequest } from '#helpers/request.js';
import {
  importNotifications,
  removeParticularNotificationConfig,
  updateParticularConfiguration
} from '#interactors/pjn/notifications.js';
import { mapNotification } from '#mappers/pjn/notifications.js';
import LegalCase from '#models/cases.js';
import { PjnNotification, notificationAggregationForQuery } from '#models/pjn/notifications/notification.js';
import Credential from '#models/systemCredential.js';
import { findEntityByIdAndUpdate } from '#utils/entity.js';
import { composePromises } from '#utils/promises.js';
import { validateEntity } from '#validations/entities.js';
import {
  deleteAndUpdateParticularConfigValidations,
  getNotificationsUpdateValidations
} from '#validations/notifications.js';
import Workspace from '#models/workspaces.js';

import User from '#models/users.js';
import { sendCardsNotificationsEmail } from '#mailers/notifications.js';
import mongoose from 'mongoose';

export const getNotifications = async ({ query: { assigned, ...restQuery }, user }, res) => {
  const workspace = await Workspace.findById(user.workspace);

  return composePromises([
    () =>
      buildAggregation({
        Model: PjnNotification,
        query: restQuery,
        initialFilter: {
          credentials: { in: workspace.credentials || [] }
        },
        initialSort: { date: -1 },
        extraAggregations: notificationAggregationForQuery(workspace.id, user, assigned === 'true'),
        initialLimit: 200
      }),
    notifications => {
    // console.log('[🧾 DEBUG] Notificaciones crudas desde MongoDB:', JSON.stringify(notifications, null, 2));
    return endRequest({ response: notifications.map(mapNotification(workspace)), code: 200, res });
  }
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error getting notifications',
      internalCode: '1037'
    })
  );
};

export const updateNotification = ({ params: { id }, body, user }, res) =>
  composePromises([
    () => PjnNotification.findById(id),
    notification => validateEntity(notification, getNotificationsUpdateValidations(id, body, user)),
    validatedCase => findEntityByIdAndUpdate(validatedCase, body, PjnNotification),
    callEndRequest({
      response: {
        message: 'Notification updated successfully'
      },
      code: 201,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error updating notification',
      internalCode: '1055'
    })
  );

export const importPjnNotifications = ({ body: { credentialId }, user }, res) =>
  composePromises([
    () => {
      console.log('[🔍 Paso 1] Buscando credentialId:', credentialId);
      return Credential.findById(credentialId);
    },
    credential => {
      console.log('[🔍 Paso 2] Credential encontrada:', credential);
      if (!credential?.importedNotifications) {
        console.log('[🟡 Importando notificaciones para]', credentialId);
        return importNotifications(user, credentialId)();
      }
    },
    () => {
      console.log('[🔁 Paso 3] Marcando credential como importada');
      return findEntityByIdAndUpdate({ id: credentialId }, { importedNotifications: true }, Credential);
    },
    callEndRequest({
      response: {
        message: 'PJN notifications imported successfully'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error importing PJN notifications',
      internalCode: '1139'
    })
  );

export const updateCaseNotification = ({ params: { id }, body, user }, res) =>
  composePromises([
    () => LegalCase.findById(id),
    legalCase => validateEntity(legalCase, deleteAndUpdateParticularConfigValidations(id, user)),
    () => updateParticularConfiguration(user, id, body),
    callEndRequest({
      response: {
        message: 'Particular config updated successfully'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error updating particular config',
      internalCode: '1066'
    })
  );

// eslint-disable-next-line id-length
export const deleteParticularNotificationConfig = ({ params: { id }, user }, res) => {
  composePromises([
    () => LegalCase.findById(id),
    legalCase => validateEntity(legalCase, deleteAndUpdateParticularConfigValidations(id, user)),
    validatedLegalCase => removeParticularNotificationConfig(user, validatedLegalCase),
    callEndRequest({
      response: {
        message: 'Particular config deleted successfully'
      },
      code: 200,
      res
    })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error deleting particular config',
      internalCode: '1061'
    })
  );
};
const expKey = (raw) => {
  if (!raw) return '';
  let s = String(raw).normalize('NFKC').toUpperCase().trim();

  // Conserva dígitos y "/" para tolerar formatos con puntos, espacios, etc.
  s = s.replace(/[^\d/]/g, '');

  // Soporta "NNNNN/AAAA" (año 4 dígitos)
  const m = s.match(/(\d+)\s*\/\s*(\d{4})/);
  if (!m) return '';

  const num = String(parseInt(m[1], 10)); // <-- quita ceros a la izquierda
  const year = m[2];
  return `${num}/${year}`;
};
export const sendUnnotifiedPjnNotificationsIndividually = (req, res) => {
  const rid = req?.requestId || Math.random().toString(36).slice(2, 8);
  const L = (...a) => console.log(`[PJN-MAIL:${rid}]`, ...a);
  const E = (...a) => console.error(`[PJN-MAIL:${rid}]`, ...a);

  endRequest({ response: { message: 'PJN notifications email job started' }, code: 200, res });

  (async () => {
    try {
      // 2) incluye docs sin campo wasNotified
      const notifs = await PjnNotification.find({
        $or: [{ wasNotified: { $exists: false } }, { wasNotified: { $ne: true } }]
      }).lean();

      L('notifs a procesar:', notifs.length);

      for (const notif of notifs) {
        const credIds = notif.credentials || [];
        if (!credIds.length) { L('skip: notif sin credentials', notif._id); continue; }

        const users = await User.find(
          {
            credentials: { $in: credIds },
            didOnboarding: true,
            particularNotifications: { $elemMatch: { cardNotificationIsActive: true } }
          },
          { name: 1, surname: 1, email: 1, credentials: 1, particularNotifications: 1, workspace: 1 }
        ).lean();

        if (!users.length) { L('skip: sin usuarios candidatos', { notif: notif._id, credIds }); continue; }

        const allActivePnIds = [
          ...new Set(
            users.flatMap(u =>
              (u.particularNotifications || [])
                .filter(p => p?.cardNotificationIsActive === true)
                .map(p => String(p?._id))
                .filter(Boolean)
            )
          )
        ];

        if (!allActivePnIds.length) { L('skip: usuarios sin PN activas', { users: users.length }); }

        let casesById = new Map();
        if (allActivePnIds.length) {
          const cases = await LegalCase.find(
            { _id: { $in: allActivePnIds } },
            { _id: 1, 'caseType.typeFields.number': 1 }
          ).lean();
          casesById = new Map(cases.map(c => [String(c._id), c.caseType?.typeFields?.number]));
        }

        const notifExpNumber = notif?.pjnFile?.number;
        if (!notifExpNumber) { L('skip: notif sin pjnFile.number', notif._id); continue; }

        const notifBase = expKey(notifExpNumber);
        let anySent = false;

        for (const u of users) {
          const numbersForUserRaw = (u.particularNotifications || [])
            .filter(p => p?.cardNotificationIsActive === true)
            .map(p => casesById.get(String(p?._id)))
            .filter(Boolean);

          const numbersForUser = new Set(numbersForUserRaw.map(expKey));

          // 3) log si no matchea
          if (!numbersForUser.has(notifBase)) {
            L('skip match', {
              email: u.email,
              notifExpNumber,
              notifBase,
              userNums: numbersForUserRaw,
              userNumsBase: [...numbersForUser]
            });
            continue;
          }

          try {
            const result = await sendCardsNotificationsEmail(u, [notif]);

            const payload = result?.data ?? result;
            const items = Array.isArray(payload) ? payload : [];

            if (items.length === 0) {
              E(`Mailchimp vació para ${u.email}`, result);
              continue;
            }

            const ACCEPTED = new Set(['SENT','QUEUED','SCHEDULED']);
            const accepted = items.some(it => ACCEPTED.has(String(it?.status || '').toUpperCase()));

            if (!accepted) {
              E(`Mail NO aceptado para ${u.email}`, items);
              continue;
            }

            L(`OK enviado/aceptado para ${u.email}`, items);
            anySent = true;

            const id = new mongoose.Types.ObjectId(String(notif._id));
            const upd = await PjnNotification.updateOne(
              { _id: id, wasNotified: { $ne: true } },
              { $set: { wasNotified: true }, $currentDate: { updatedAt: true } }
            );
            L('wasNotified.updateOne => matched:', upd.matchedCount, 'modified:', upd.modifiedCount);

            const after = await PjnNotification.findById(id, { wasNotified: 1, updatedAt: 1 }).lean();
            L('after read-back =>', after);

          } catch (err) {
            E(`ERROR enviando a ${u.email}:`, err?.response?.data || err?.message || err);
          }
        }

        if (anySent) {
          const id = new mongoose.Types.ObjectId(String(notif._id));
          const res2 = await PjnNotification.updateOne(
            { _id: id, wasNotified: { $ne: true } },
            { $set: { wasNotified: true }, $currentDate: { updatedAt: true } }
          );
          L('final safeguard update => matched:', res2.matchedCount, 'modified:', res2.modifiedCount);
          const after2 = await PjnNotification.findById(id, { wasNotified: 1 }).lean();
          L('final read-back =>', after2);
        }
      }

      L('✅ Job de emails por notificación finalizado');
      L('DB usada =>', PjnNotification.db?.name, '/', PjnNotification.collection?.name);
    } catch (err) {
      E('❌ Error en job de emails por notificación:', err);
    }
  })();
};

export const runPjnScraperNotification = async ({ body }, res) => {
  try {
    const base = (process.env.PYTHON_SCRAPPER_URL || '').trim().replace(/\/+$/, '');
    const apiKey = (process.env.PYTHON_SERVICE_TOKEN || '').trim();

    if (!base) {
      throw new Error('PYTHON_SCRAPPER_URL no está configurado');
    }
    if (!apiKey) {
      throw new Error('PYTHON_SERVICE_TOKEN no está configurado');
    }

    const url = `${base}/pjn-notifications`;

    // { "credentialId": "64ff...", "force": true, "showBrowser": false, "debug": false }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1000 * 60 * 10); // 10 min

    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey
      },
      body: JSON.stringify(body || {}),
      signal: controller.signal
    });
    clearTimeout(timeout);

    const text = await resp.text();
    let data;
    try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }

    if (!resp.ok) {
      const msg = data && data.detail ? data.detail : `Python respondió ${resp.status}`;
      throw new Error(msg);
    }

    return endRequest({ response: data, code: 200, res });
  } catch (err) {
    return catchRequest({
      err,
      res,
      message: 'Error llamando al scrapper de Python',
      internalCode: 'PJN-PYTHON-CALL'
    });
  }
};