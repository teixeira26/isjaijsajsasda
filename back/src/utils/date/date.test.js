import { addDays } from '@Zerf-dev/utils';

import '../../../tests/mocks/i18next.js';
import { areSameDay } from './index.js';

describe('date', () => {
  const today = new Date();
  const yesterday = addDays(today, -1);
  const tomorrow = addDays(today, 1);

  it('should be falsy that today is the same date that tomorrow', () => {
    expect(areSameDay(tomorrow, yesterday)).toBeFalsy();
  });
  it('should be truthy that today is the same date that today', () => {
    expect(areSameDay(today, today)).toBeTruthy();
  });
});
