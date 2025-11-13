import { Text, View } from '@react-pdf/renderer';

import { styles } from '../../styles';

import { buildDateAndHour, currentDate } from '#utils/date';

import FooterLogo from './components/FooterLogo';

function Footer() {
  return (
    <View fixed style={styles.footer}>
      <Text
        style={styles.footerText}
        render={({ pageNumber }) => `Pag${pageNumber} - ${buildDateAndHour(currentDate())}`}
      />
      <FooterLogo />
    </View>
  );
}

export default Footer;
