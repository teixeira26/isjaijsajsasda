import { node, bool, shape, string } from 'prop-types';
import React from 'react';
import cn from 'classnames';

import styles from './styles.module.scss';

function OnboardingWrapper({
  IllustrationContent,
  illustrationProps,
  illustrationContainerClassName,
  withBackgroundColor,
  withDefaultDisplay,
  contentContainerClassName,
  children
}) {
  return (
    <div className={styles.container}>
      <div
        className={cn(styles.illustrationContainer, illustrationContainerClassName, {
          [styles.illustrationDisplay]: withDefaultDisplay,
          [styles.illustrationContainerColor]: withBackgroundColor
        })}>
        {IllustrationContent && <IllustrationContent {...illustrationProps} />}
      </div>
      <div className={cn(styles.contentContainer, contentContainerClassName || styles.defaultLandscape)}>
        {children}
      </div>
    </div>
  );
}

OnboardingWrapper.propTypes = {
  contentContainerClassName: string,
  illustrationContainerClassName: string,
  IllustrationContent: node,
  illustrationProps: shape({
    image: string,
    title: string,
    text: string
  }),
  withBackgroundColor: bool,
  withDefaultDisplay: bool
};

OnboardingWrapper.defaultProps = {
  withBackgroundColor: true,
  withDefaultDisplay: true
};

export default OnboardingWrapper;
