import { func, string } from 'prop-types';
import React from 'react';
import i18next from 'i18next';
import cn from 'classnames';

import CopyIcon from '#assets/copy.svg';
import Button from '#components/Button';
import { useIsCopying } from '#hooks/useIsCopying';

import styles from './styles.module.scss';

function ContactField({ icon, data, name, transformationToDisplayData = aData => aData }) {
  const [isCopying, copyContactField] = useIsCopying(data);

  return (
    <div className={styles.contactFieldContainer}>
      <img src={icon} alt={name} />
      <div className={cn(styles.contactFieldDataContainer, { [styles.isCopying]: isCopying })}>
        <span className={styles.contactFieldData}>
          {isCopying
            ? i18next.t('ContactModal:copiedField', { copiedField: i18next.t(`ContactModal:${name}`) })
            : transformationToDisplayData(data)}
        </span>
      </div>
      <Button type="button" onClick={copyContactField}>
        <img src={CopyIcon} alt="copy" />
      </Button>
    </div>
  );
}

ContactField.propTypes = {
  data: string,
  icon: string,
  name: string,
  transformationToDisplayData: func
};

export default ContactField;
