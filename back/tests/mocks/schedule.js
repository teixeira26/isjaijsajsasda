import * as nodeScheduleLib from 'node-schedule';

export const scheduleMock = jest.fn().mockReturnValue(true);

jest.mock('node-schedule');

nodeScheduleLib.scheduleJob.mockImplementation(scheduleMock);
