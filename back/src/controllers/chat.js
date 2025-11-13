import User from '#models/users.js';
import Workspace from '#models/workspaces.js';
import { endRequest, catchRequest } from '#helpers/request.js';

// Si estás en Node >= 18 podés usar global fetch; si no, instala node-fetch
// import fetch from 'node-fetch';

const CHAT_API_URL =
  process.env.CHAT_API_URL ||
  'https://ytuwwb2jw1.execute-api.us-east-1.amazonaws.com/prod/chat';

// Obtiene workgroup_id desde la DB: user -> workspace -> _id
const resolveWorkgroupId = async (user) => {
  // Si el middleware hasWorkspace ya setea user.workspace, lo validamos y listo
  const workspaceId = user?.workspace;
  if (workspaceId) {
    const ws = await Workspace.findById(workspaceId).select('_id').lean();
    if (ws?._id) return String(ws._id);
  }

  // Fallback: buscamos el user en DB para obtener su workspace
  const dbUser = await User.findById(user.id).select('workspace').lean();
  if (!dbUser?.workspace) throw new Error('El usuario no tiene workspace asignado');
  const ws = await Workspace.findById(dbUser.workspace).select('_id').lean();
  if (!ws?._id) throw new Error('Workspace no encontrado');
  return String(ws._id);
};

// GET /chat/context (opcional: útil si el FE quiere cachear el workgroup_id)
export const getChatContext = async ({ user }, res) => {
  try {
    const workgroup_id = await resolveWorkgroupId(user);
    return endRequest({ response: { workgroup_id }, code: 200, res });
  } catch (err) {
    return catchRequest({ err, res, message: 'Error resolviendo chat context', internalCode: 'CHAT001' });
  }
};

// POST /chat  -> proxy a la lambda con { message, workgroup_id }
export const postChatMessage = async ({ user, body }, res) => {
  try {
    const { message } = body || {};
    if (!message) throw new Error('message es requerido');

    const workgroup_id = await resolveWorkgroupId(user);

    const upstream = await fetch(CHAT_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, workgroup_id })
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      throw new Error(`Chat upstream ${upstream.status}: ${JSON.stringify(data)}`);
    }

    // Devolvemos tal cual lo que responde la lambda (p.ej. { response: "...", link: "..." })
    return endRequest({ response: data, code: 200, res });
  } catch (err) {
    return catchRequest({ err, res, message: 'Error enviando mensaje al chat', internalCode: 'CHAT002' });
  }
};
