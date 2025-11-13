import { ReactComponent as Leaf } from '#assets/leaf.svg';

import styles from './styles.module.scss';

const ILLUSTRATIONS_IDS = {
  FIRTS_LEAF: 'firtsLeaf',
  SECOND_LEAF: 'secondLeaf'
};

export const ILLUSTRATIONS = [
  {
    id: ILLUSTRATIONS_IDS.FIRTS_LEAF,
    Illustration: Leaf,
    className: styles.leaf1
  },
  {
    id: ILLUSTRATIONS_IDS.SECOND_LEAF,
    Illustration: Leaf,
    className: styles.leaf2
  }
];
