import { arrayOfIndexes } from '@Zerf-dev/utils';

import { isLastItemArray, flatMap, flattened } from './index.js';

describe('array', () => {
  const fiveIndexesArray = arrayOfIndexes(5);
  const oneToThree = arrayOfIndexes(3).map(n => n + 1);
  const oneToFive = fiveIndexesArray.map(n => n + 1);

  it('should be falsy that the second position of a generated array of 5 indexes is the last item', () => {
    expect(isLastItemArray(fiveIndexesArray, 1)).toBeFalsy();
  });
  it('should be truthy that [1,[2,3],4,[5]] flattened is [1,2,3,4,5]', () => {
    expect(flattened([1, [2, 3], 4, [5]])).toStrictEqual(oneToFive);
  });
  it('should be truthy that [1,2,3] flatMapped with [num+1] is [2,3,4]', () => {
    const plusOne = num => [num + 1];
    expect(flatMap(plusOne, oneToThree)).toStrictEqual([2, 3, 4]);
  });
});
