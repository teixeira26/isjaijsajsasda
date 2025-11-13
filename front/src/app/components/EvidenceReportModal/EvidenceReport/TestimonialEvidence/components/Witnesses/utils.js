import { arrayOfIndexes } from '@Zerf-dev/utils';

import { arrayIfCondition } from '#utils/array';

const witnessEntry = (witnesses, index) => ({ ...witnesses[index], number: index + 1 });

export const getDividedByTwo = witnessesData =>
  arrayOfIndexes(Math.ceil(witnessesData.length / 2)).map(i => {
    const firstWitnessIndex = 2 * i;
    const secondWitnessIndex = firstWitnessIndex + 1;
    return [
      witnessEntry(witnessesData, firstWitnessIndex),
      ...arrayIfCondition(secondWitnessIndex < witnessesData.length, [
        witnessEntry(witnessesData, secondWitnessIndex)
      ])
    ];
  });
