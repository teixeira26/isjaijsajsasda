/* eslint-disable no-underscore-dangle */
/* eslint-disable id-length */
import { exec } from 'child_process';

import axios from 'axios';
import schedule from 'node-schedule';

import { JOBS_KEYS } from '#constants/jobs.js';
import { DAYS_AVAILABLE_TO_LEAVE_NOTE } from '#constants/pjn/pjn.js';
import { pjnLeaveNote } from '#controllers/pjn.js';
import { ARGENTINA_HOLIDAYS, SATURDAY } from '#utils/date/constants.js';
import { getNextBusinessDay } from '#utils/date/index.js';
import { getJobId } from '#utils/jobs.js';
import { updateSubscriptions } from '#interactors/mercadoPago/subscriptions.js';
import Task, { createTasksReminderAggregation } from '#models/tasks.js';
import { scheduleTaskReminder } from '#interactors/tasks.js';

// Comandos de cron jobs

const executeScript = script => {
  exec(script, (err, stdout, stderr) => {
    if (err) {
      console.error(`Error al ejecutar el script: ${stderr}`);
      return;
    }
    console.log(`Salida del script: ${stdout}`);
  });
};

// Inicializar los cron jobs
const initializeHolidaysLeaveNoteCrons = () => {
  ARGENTINA_HOLIDAYS.forEach(holidayDate => {
    if (DAYS_AVAILABLE_TO_LEAVE_NOTE.includes(holidayDate.getDay())) {
      schedule.scheduleJob(
        getJobId(JOBS_KEYS.PJN_LEAVE_NOTE, holidayDate),
        getNextBusinessDay(holidayDate),
        pjnLeaveNote
      );
    }
  });
};

const initializeTaskReminderCrons = async () => {
  const plainTasks = await Task.aggregate(createTasksReminderAggregation());
  const tasks = await Task.find({ _id: { $in: plainTasks.map(task => task._id) } });

  tasks.forEach(task => {
    scheduleTaskReminder(task);
  });
};

const initalizeUpdateSubscriptionCrons = () => {
  const saturdayRule = new schedule.RecurrenceRule();
  saturdayRule.dayOfWeek = [SATURDAY];
  saturdayRule.hour = 9;
  saturdayRule.minute = 0;
  saturdayRule.tz = 'America/Buenos_Aires';

  return schedule.scheduleJob(getJobId(JOBS_KEYS.UPDATE_SUBSCRIPTIONS), saturdayRule, updateSubscriptions);
};

// Nueva función para ejecutar el servicio PJN notifications
const executePjnNotifications = async () => {
  try {
    console.log('Ejecutando llamada a PJN Notifications...');

    const response = await axios.post(
      `${process.env.PYTHON_SCRAPPER_URL}/pjn-notifications}`,
      {
        force_reimport: true,
        show_browser: false
      },
      {
        headers: {
          accept: 'application/json',
          'X-API-Key': process.env.PYTHON_SERVICE_TOKEN,
          'Content-Type': 'application/json'
        },
        timeout: 300000
      }
    );

    console.log('PJN Notifications ejecutado exitosamente:', response.status);
    console.log('Respuesta:', response.data);
  } catch (error) {
    console.error('Error al ejecutar PJN Notifications:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    }
  }
};

// Nueva función para ejecutar el servicio PJN notifications
const executePjnScrapper = async () => {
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

// Nueva función para ejecutar el servicio PJN notifications
const executePjnNotificationsEmail = async () => {
  try {
    console.log('Ejecutando llamada a PJN Notifications...');

    const response = await axios.post(
      `${process.env.PYTHON_SCRAPPER_URL}/email-notifications}`,
      {
        force_reimport: true,
        show_browser: false
      },
      {
        headers: {
          accept: 'application/json',
          'X-API-Key': process.env.PYTHON_SERVICE_TOKEN,
          'Content-Type': 'application/json'
        },
        timeout: 300000
      }
    );

    console.log('PJN Notifications ejecutado exitosamente:', response.status);
    console.log('Respuesta:', response.data);
  } catch (error) {
    console.error('Error al ejecutar PJN Notifications:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    }
  }
};

// Cron jobs adicionales para ejecutar tus scripts
const initializeAdditionalCrons = () => {
  // update-all-lawyers-files-and-notifications
  schedule.scheduleJob('0 11,15,19,23 * * *', () => {
    executeScript('yarn update-all-lawyers-files-and-notifications');
  });

  // update-all-lawyers-files-other-tables
  schedule.scheduleJob('0 13 * * 6', () => {
    executeScript('yarn update-all-lawyers-files-other-tables');
  });

  // check-scraper-health
  schedule.scheduleJob('45 10,14,18,22 * * *', () => {
    executeScript('yarn check-scraper-health');
  });

  // pjn-leave-note
  schedule.scheduleJob('0 12 * * 2,5', () => {
    executeScript('yarn pjn-leave-note');
  });

  // pjn-retry-leave-note
  schedule.scheduleJob('0 13 * * 2,5', () => {
    executeScript('yarn pjn-retry-leave-note');
  });

  // free-trial-end-reminder
  schedule.scheduleJob('0 8 * * *', () => {
    executeScript('yarn free-trial-end-reminder');
  });

  // delete-legal-cases
  schedule.scheduleJob('0 0 * * *', () => {
    executeScript('yarn delete-legal-cases');
  });

  // PJN Notifications - ejecutar a las 00:00 y 20:00
  schedule.scheduleJob('0 0,20 * * *', () => {
    executePjnNotifications();
  });
  // PJN Notifications Email - ejecutar una vez al día a las 22:00
  schedule.scheduleJob('0 22 * * *', () => {
    executePjnNotificationsEmail();
  });
  // PJN Scrapper - ejecutar a las 00:00, 8:00, 12:00 y 16:00
  schedule.scheduleJob('0 0,8,12,16 * * *', () => {
    executePjnScrapper();
  });
};

export const initializeAllCrons = () => {
  initializeHolidaysLeaveNoteCrons();
  initializeTaskReminderCrons();
  initalizeUpdateSubscriptionCrons();
  initializeAdditionalCrons();
};
