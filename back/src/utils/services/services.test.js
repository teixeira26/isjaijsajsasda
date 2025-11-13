import { mockInfo, mockError } from '../../../tests/mocks/logs.js';

import { createService } from './index.js';

const errorResponseFunc = () => Promise.resolve({ ok: false, data: 'error' });

const failFunc = () => Promise.reject(new Error('error'));

describe('services utils', () => {
  beforeEach(() => {
    mockInfo.mockClear();
    mockError.mockClear();
  });

  it('logs error if response returns ok false', async () => {
    await createService({ service: 'test', functions: [errorResponseFunc] });
    expect(mockInfo).toHaveBeenLastCalledWith({ msg: 'Error test', resData: 'error' });
  });

  it('logs error if service fails', async () => {
    await createService({ service: 'test', functions: [failFunc] }).catch(() => null);
    expect(mockError).toHaveBeenCalled();
  });
});
