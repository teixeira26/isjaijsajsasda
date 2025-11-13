import { COMPONENTS_IDS } from './constants';
import styles from './styles.module.scss';

export const addLeadingZeros = (num, totalLength) => String(num ? num : 0).padStart(totalLength, '0');

export const formatTime = value => (value ? addLeadingZeros(value, 2) : '00');

export const timeToString = (value = {}) =>
  `${addLeadingZeros(value.hour, 2)}:${addLeadingZeros(value.minute, 2)}`;

export const getInputComponents = ({ hour, setHour, minute, setMinute }) => [
  {
    id: COMPONENTS_IDS.FIRTS_INPUT,
    Component: 'input',
    value: hour,
    onChange: setHour,
    type: 'number',
    className: styles.timeInput
  },
  {
    id: COMPONENTS_IDS.DECORATION,
    Component: 'p',
    children: ':',
    className: styles.decoration
  },
  {
    id: COMPONENTS_IDS.SECOND_INPUT,
    Component: 'input',
    value: minute,
    onChange: setMinute,
    type: 'number',
    className: styles.timeInput
  },
  {
    id: COMPONENTS_IDS.LABEL,
    Component: 'p',
    children: 'Hs',
    className: styles.timeFormat
  }
];
