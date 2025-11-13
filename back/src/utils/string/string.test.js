/* eslint-disable max-statements */
import { alphabeticCompare, isPositiveNumber } from './index.js';

describe('string', () => {
  it('should return 0 if both strings are equals', () => {
    expect(alphabeticCompare('Soso', 'Soso')).toBeTruthy();
  });
  it('should be a number greater than 0', () => {
    expect(isPositiveNumber('1')).toBeTruthy();
  });
  it('shouldn`t be a number greater than 0', () => {
    expect(isPositiveNumber('Not a number')).toBeFalsy();
  });
});
