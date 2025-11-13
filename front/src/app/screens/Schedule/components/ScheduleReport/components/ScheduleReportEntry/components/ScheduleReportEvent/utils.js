import { styles } from '../../../../styles';

import { TYPE_TO_BG_COLOR } from './constants';

export const getEventStyles = type => ({
  container: [styles.header, { height: 30, backgroundColor: '#F2F6F6' }],
  title: [styles.text, { width: 240, paddingRight: 8 }],
  typeContainer: { alignItems: 'center', flexDirection: 'row', width: 138, paddingRight: 8 },
  typeSquare: [styles.square, { backgroundColor: TYPE_TO_BG_COLOR[type] }],
  typeText: styles.text,
  time: styles.text
});
