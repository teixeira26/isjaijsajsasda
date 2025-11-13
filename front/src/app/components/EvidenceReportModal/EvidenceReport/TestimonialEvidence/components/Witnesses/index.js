import { View } from '@react-pdf/renderer';
import { arrayOf, shape } from 'prop-types';

import WitnessInformation from './components/WitnessInformation';
import { getDividedByTwo } from './utils';

function Witnesses({ witnessesData }) {
  const dividedByTwo = getDividedByTwo(witnessesData);
  return (
    <View>
      {dividedByTwo.map(witnesses => (
        <View
          key={witnesses[0]?.number || 0}
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'stretch' }}>
          {witnesses.map(witness => (
            <WitnessInformation key={witness.number} witness={witness} />
          ))}
        </View>
      ))}
    </View>
  );
}

Witnesses.propTypes = {
  witnessesData: arrayOf(shape({}))
};

export default Witnesses;
