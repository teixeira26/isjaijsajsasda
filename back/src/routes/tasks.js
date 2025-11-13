import {
  createTask,
  deleteTask,
  exportUserTasks,
  getAllTasks,
  getTasks,
  updateTask
} from '#controllers/tasks.js';
import { authenticateUser as authenticate } from '#middlewares/auth.js';
import hasWorkspace from '#middlewares/hasWorkspace.js';

const createTaskRoutes = app => {
  app.get('/tasks/:id', [authenticate, hasWorkspace], getTasks);
  app.post('/tasks', [authenticate, hasWorkspace], createTask);
  app.put('/tasks/:id', [authenticate, hasWorkspace], updateTask);
  app.delete('/tasks/:id', [authenticate, hasWorkspace], deleteTask);
  app.get('/tasks', [authenticate, hasWorkspace], getAllTasks);
  app.get('/tasks/users/:userId/export.ics', [], exportUserTasks);
};

export default createTaskRoutes;
