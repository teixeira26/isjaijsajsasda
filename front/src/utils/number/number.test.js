import { setValueInRange } from './index';

describe('number', () => {
  describe('setValueInRange', () => {
    const minValue = 1;
    const maxValue = 10;
    it('should return the minValue if the current value is below', () => {
      const currentValue = 0;
      expect(setValueInRange(currentValue, minValue, maxValue)).toBe(minValue);
    });
    it('should return the maxValue if the current value exceed it', () => {
      const currentValue = 20;
      expect(setValueInRange(currentValue, minValue, maxValue)).toBe(maxValue);
    });
    it('should return the current value if is in range', () => {
      const currentValue = 8;
      expect(setValueInRange(currentValue, minValue, maxValue)).toBe(currentValue);
    });
  });
});
