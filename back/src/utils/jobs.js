import schedule from 'node-schedule';

export const getJobId = (key, id = new Date()) => `${key}:${id}`;

export const tryAgainOnceIfCronFails = (cronFunction, jobId, dateToRetry) =>
  cronFunction().catch(err => {
    schedule.scheduleJob(jobId, dateToRetry, cronFunction);
    return Promise.reject(err);
  });

export const scheduleJobToDate = (job, jobId, date) => schedule.scheduleJob(jobId, date, job);
