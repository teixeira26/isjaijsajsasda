import { ReactComponent as UbuntuLogo } from '#assets/ubuntu-logo.svg';
import { ReactComponent as Leaf } from '#assets/leaf.svg';

import styles from './styles.module.scss';

export const ILLUSTRATIONS = [
  {
    id: 'ubuntuLogo',
    Illustration: UbuntuLogo,
    className: styles.stepLogo
  },
  {
    id: 'firtsLeaf',
    Illustration: Leaf,
    className: styles.leaf1
  },
  {
    id: 'secondLeaf',
    Illustration: Leaf,
    className: styles.leaf2
  }
];
