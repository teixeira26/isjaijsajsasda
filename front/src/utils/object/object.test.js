/* eslint-disable camelcase */
import { it } from 'date-fns/locale';

import { reverseObjectOrder, omitKeys } from './index';

describe('object', () => {
  it('should remove a key', () => {
    const obj = {
      a: 'a',
      b: 'b'
    };
    expect(omitKeys(obj, ['a'])).toStrictEqual({ b: 'b' });
  });
  it('should reverse an object order', () => {
    const obj = {
      a: 'a',
      b: 'b'
    };
    expect(reverseObjectOrder(obj)).toStrictEqual({
      b: 'b',
      a: 'a'
    });
  });
});
