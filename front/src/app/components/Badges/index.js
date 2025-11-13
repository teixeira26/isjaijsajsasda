import { arrayOf, string, func } from 'prop-types';
import cn from 'classnames';

import Badge from '../Badge';

import styles from './styles.module.scss';

function Badges({ values, badgesContainer, remove, ...badgeProps }) {
  const badges = values.map(({ key, label }) => (
    <Badge key={label} value={label} onClick={() => remove(key, label)} {...badgeProps} />
  ));

  return <div className={cn(styles.container, badgesContainer)}>{badges}</div>;
}

Badges.propTypes = {
  badgesContainer: string,
  remove: func,
  values: arrayOf(string)
};

export default Badges;
