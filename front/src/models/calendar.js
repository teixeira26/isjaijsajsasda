export const mapTask = task => ({
  ...task,
  start: new Date(task?.startDate),
  end: new Date(task?.endDate),
  reminder: new Date(task?.reminder),
  title: task?.title,
  type: task?.taskType
});

export const mapTasks = (tasks = []) => tasks.map(mapTask);

export const sortEventsByStartDate = (events = []) =>
  [...events].sort((a, b) => new Date(a.startDate) - new Date(b.startDate));

export const getEventsOfLegalCase = (events = [], legalCaseId) =>
  events.filter(event => event.legalCase?.id === legalCaseId);
