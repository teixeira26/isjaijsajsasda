/* eslint-disable max-statements */
import { isValidEmail } from './index';

describe('string', () => {
  it('should be falsy that the given email is valid', () => {
    expect(isValidEmail('Esto no es un email')).toBeFalsy();
  });
  it('should be truthy that the given email is valid', () => {
    expect(isValidEmail('testing@zerf.com.ar')).toBeTruthy();
  });
  it('should be falsy that an email without user is valid', () => {
    expect(isValidEmail('@zerf.com.ar')).toBeFalsy();
  });
  it('should be falsy that an email without domain is valid', () => {
    expect(isValidEmail('testing@')).toBeFalsy();
  });
  it('should be falsy that an email without at sign is valid', () => {
    expect(isValidEmail('testingzerf.com.ar')).toBeFalsy();
  });
});
