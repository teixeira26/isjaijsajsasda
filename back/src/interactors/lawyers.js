/* eslint-disable no-underscore-dangle */
import { inspect } from 'util';

import { logger } from '#logger';

import User, { createActiveUsersAggregation } from '#models/users.js';
import { composePromises, parallelSettledTasksWithLimit } from '#utils/promises.js';

export const executeActionForEachLawyer = action => () =>
  composePromises([
    () => User.aggregate(createActiveUsersAggregation()),
    plainLawyers => User.find({ _id: { $in: plainLawyers.map(lawyer => lawyer._id) } }),
    lawyers =>
      parallelSettledTasksWithLimit(
        lawyers.map(lawyer => () => action(lawyer)),
        5,
        'executeActionForEachLawyer'
      )
  ])().catch(err => logger.error(err));

// eslint-disable-next-line id-length
export const executeActionForEachLawyerOfWorkspace = (workspace, action) => () =>
  composePromises([
    () => User.find({ _id: { $in: workspace.members } }),
    lawyers => Promise.allSettled(lawyers.map(action)),
    results => {
      logger.info(`results of executeActionForEachLawyerOfWorkspace for workspace ${workspace.id}`);
      results.forEach(({ status, reason }) =>
        logger.info(`${status}: ${inspect(reason, { showHidden: false, depth: null })}`)
      );
    }
  ])().catch(err => logger.error(err));
