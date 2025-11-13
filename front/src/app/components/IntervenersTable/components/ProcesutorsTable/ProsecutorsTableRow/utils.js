import { HEADER_IDS } from '../constants';
import styles from '../../styles.module.scss';

export const prosecutorsTableRow = ({ prosecution, prosecutor }) => [
  {
    id: HEADER_IDS.PROSECUTION,
    child: prosecution,
    className: styles.field
  },
  {
    id: HEADER_IDS.PROSECUTOR,
    child: prosecutor,
    className: styles.field
  }
];
