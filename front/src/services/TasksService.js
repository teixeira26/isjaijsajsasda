import api from '#config/api';
import { getQueryString } from '#utils/parseUrl';

export const getTasks = ({ legalCaseId, ...query }) =>
  api.get(`/tasks/${legalCaseId}${getQueryString(query)}`);
export const createTask = data => api.post('/tasks', data);
export const updateTask = ({ id, ...data }) => api.put(`/tasks/${id}`, data);
export const deleteTask = id => api.delete(`/tasks/${id}`);
export const getWorkspaceTasks = query => api.get(`/tasks${getQueryString(query)}`);
