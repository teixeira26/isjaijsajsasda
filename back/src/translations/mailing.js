import i18next from 'i18next';

import { TASK_TYPE } from '#constants/tasks.js';
import { ROLES } from '#constants/users.js';

i18next.addResources('es', 'Email', {
  cardsNotifications: 'Nuevas cédulas electrónicas',
  actionsNotifications: 'Nuevas actuaciones en expedientes',
  calendarEventNotifications: '{{name}}, su próxima tarea comenzará en {{remainingTime}}',
  noteEmail: 'Nuevas notas automáticas',
  noteErrorEmail: 'Error al dejar notas automáticas',
  workspaceInvitation: 'Ha sido invitado a trabajar en Ubuntulaw',
  legalCaseAssignation: 'Ha sido asignado a un expediente en Ubuntulaw',
  taskAssignation: 'Ha sido asignado a una tarea en Ubuntulaw',
  roleAssignment: 'Ha sido asignado a un nuevo rol en Ubuntulaw',
  actionMention: '{{name}} te ha mencionado en un comentario.',
  welcomeToUbuntulaw: 'Bienvenido a Ubuntulaw',
  freeTrialEndReminder: 'Recordatorio: Tu prueba gratuita vence pronto'
});

i18next.addResources('es', 'RoleEmail', {
  [ROLES.ADMIN]:
    'En su nuevo rol de Administrador puede: administrar los usuarios del espacio, asignar usuarios a expedientes y tareas e importar expedientes.',
  [ROLES.LAWYER]:
    'En su nuevo rol de Colaborador puede: asignar usuarios a expedientes y tareas en los expedientes vinculados a sus credenciales propias y trabajar en expedientes donde fue asignado.',
  [ROLES.OWNER]:
    'En su nuevo rol de Dueño puede: administrar los usuarios del espacio, importar expedientes, asignar usuarios a expedientes y tareas, gestionar la suscripción y borrar el espacio.<br>Debido a que el dueño anterior le cedió su rol, debe adquirir una nueva suscripción.'
});

i18next.addResources('es', 'Role', {
  [ROLES.OWNER]: 'Dueño',
  [ROLES.ADMIN]: 'Administrador',
  [ROLES.LAWYER]: 'Colaborador'
});

i18next.addResources('es', 'Task', {
  [TASK_TYPE.EXPIRATION]: 'Vencimiento',
  [TASK_TYPE.REMINDER]: 'Recordatorio',
  [TASK_TYPE.AUDIENCE]: 'Audiencia',
  [TASK_TYPE.OTHER]: 'Otros',
  [TASK_TYPE.UNDEFINED]: 'Sin definir'
});
