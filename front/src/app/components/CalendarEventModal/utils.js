import moment from 'moment';
import 'moment/locale/es';
import cn from 'classnames';
import i18next from 'i18next';

import { ReactComponent as Calendar } from '#assets/calendar.svg';
import { ReactComponent as Camera } from '#assets/camera.svg';
import { ReactComponent as Bell } from '#assets/bell.svg';
import { ReactComponent as Clock } from '#assets/clock.svg';
import { ReactComponent as Delete } from '#assets/delete.svg';
import { ReactComponent as Edit } from '#assets/edit.svg';
import IconButton from '#components/IconButton';
import { openNewWindow } from '#utils/window';
import { defaultFunction } from '#utils/functions';

import styles from './styles.module.scss';

export const translateEventFields = (key, options) => i18next.t(`Event:${key}`, options);

export const getTimeDifference = (start, end) => {
  const difference = moment.duration(moment(end).diff(moment(start)));
  return difference.asMinutes() > 59 ? `${difference.asHours()}hs` : `${difference.asMinutes()}min`;
};

export const getComponents = ({
  type,
  audienceLink,
  reminder,
  date,
  duration,
  legalCase,
  legalEvidence,
  legalAction,
  legalActionId,
  redirectToFileDetails = defaultFunction,
  redirectToLegalAction = defaultFunction
}) => [
  {
    Icon: () => <span className={styles[`${type}Icon`]} />,
    label: translateEventFields(type),
    labelClassName: styles.label
  },
  {
    Icon: () => <Camera className={styles.icon} />,
    label: translateEventFields('audienceLink'),
    labelClassName: cn(styles.label, styles.link),
    onClick: () => openNewWindow(audienceLink),
    hide: !audienceLink
  },
  {
    Icon: () => <Bell className={styles.icon} />,
    label: reminder,
    fieldContainer: styles.reminderContainer,
    labelClassName: styles.label,
    hide: !reminder
  },
  {
    Icon: () => <Calendar className={styles.icon} />,
    label: date,
    labelClassName: styles.label
  },
  {
    Icon: () => <Clock className={styles.icon} />,
    label: duration,
    labelClassName: styles.label
  },
  {
    title: translateEventFields('legalCase'),
    label: legalCase,
    labelClassName: cn(styles.secondaryLabel, styles.link),
    onClick: redirectToFileDetails,
    hide: !legalCase
  },
  {
    title: translateEventFields('legalAction'),
    label: legalAction,
    labelClassName: cn(styles.secondaryLabel, styles.link),
    onClick: redirectToLegalAction(legalActionId),
    hide: !legalAction
  },
  {
    title: translateEventFields('legalEvidence'),
    label: legalEvidence,
    className: styles.secondaryLabel,
    hide: !legalEvidence
  }
];

export const getHeaderComponents = ({ onDeleteEvent, onEditEvent }) => [
  {
    Component: IconButton,
    label: i18next.t('Buttons:edit'),
    onClick: onEditEvent,
    children: <Edit />
  },
  {
    Component: IconButton,
    label: i18next.t('Buttons:delete'),
    onClick: onDeleteEvent,
    children: <Delete />
  }
];
