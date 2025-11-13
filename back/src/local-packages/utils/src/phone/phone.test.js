import { formatPhoneNumber, getCleanedPhoneNumber } from './index';

describe('string', () => {
  it('should be that the given phone number is cleared after', () => {
    expect(getCleanedPhoneNumber('+1 202-918-2132')).toBe('12029182132');
  });
  it('should be that the given phone number is formatted by default as a chilean phone number', () => {
    expect(formatPhoneNumber('+56945454545')).toBe('+56 9 4545 4545');
  });
});
