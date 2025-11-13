import i18next from 'i18next';
import cn from 'classnames';
import { arrayOf, func, string } from 'prop-types';

import Button from '#components/Button';

import styles from './styles.module.scss';

function VariantSelector({ planVariant, setPlanVariant, variants }) {
  return (
    <div className={styles.variantContainer}>
      {variants.map(variant => (
        <Button
          key={variant}
          className={cn(styles.variantButton, { [styles.selected]: variant === planVariant })}
          onClick={() => setPlanVariant(variant)}>
          {i18next.t(`SubscriptionPlans:${variant}`)}
        </Button>
      ))}
    </div>
  );
}

VariantSelector.propTypes = {
  planVariant: string,
  setPlanVariant: func,
  variants: arrayOf(string)
};

export default VariantSelector;
