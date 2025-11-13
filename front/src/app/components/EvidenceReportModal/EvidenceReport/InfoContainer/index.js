import { Text, View } from '@react-pdf/renderer';
import { shape, string } from 'prop-types';

import { styles } from './styles';
import { mapFileInformation } from './utils';

function InfoContainer({ part, legalCase }) {
  const info = mapFileInformation(legalCase, part);

  return (
    <View style={styles.infoContainer}>
      {info.map(({ title, text }) => (
        <View style={styles.info} key={title}>
          <View style={styles.infoDot} />
          <Text>
            <Text style={styles.infoTitle}>{title}:</Text> <Text style={styles.infoText}>{text}</Text>
          </Text>
        </View>
      ))}
    </View>
  );
}

InfoContainer.propTypes = {
  legalCase: shape({}),
  part: string
};

export default InfoContainer;
