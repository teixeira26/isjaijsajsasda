import '../../../tests/mocks/i18next.js';

import { removeEmptyKeys } from './index.js';

describe('object', () => {
  it('should delete all the empty keys', () => {
    const object = removeEmptyKeys({
      a: null,
      b: 'sebastianTorrico',
      c: undefined,
      d: 0,
      f: undefined
    });
    const values = Object.values(object);
    expect(values.some(value => [undefined, null].includes(value))).toBeFalsy();
  });
});
