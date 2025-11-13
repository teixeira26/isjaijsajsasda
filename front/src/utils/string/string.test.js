/* eslint-disable max-statements */
import { alphabeticCompare } from './index';

describe('string', () => {
  it('should return 0 if both strings are equals', () => {
    expect(alphabeticCompare('Soso', 'Soso')).toBeTruthy();
  });
});
