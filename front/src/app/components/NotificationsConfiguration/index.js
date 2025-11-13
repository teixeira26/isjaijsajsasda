import { useForm } from 'react-hook-form';
import { Fragment } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import ConfigurationTitle from '#components/ConfigurationTitle';

import styles from './styles.module.scss';
import { mapDefaultValues } from './mappers';
import { getConfigurationsComponents } from './utils';

function NotificationsConfiguration() {
  const currentUser = useSelector(state => state.auth.currentUser);
  const formProps = useForm({
    mode: 'onSubmit',
    defaultValues: mapDefaultValues(currentUser?.role?.roleFields)
  });
  const dispatch = useDispatch();

  return (
    <form className={styles.container}>
      {getConfigurationsComponents(dispatch).map(({ id, mainTitle, Component, ...props }) => (
        <Fragment key={id}>
          <ConfigurationTitle title={mainTitle} />
          <div className={styles.innerContainer}>
            {!!Component && <Component {...props} {...formProps} />}
          </div>
        </Fragment>
      ))}
    </form>
  );
}

export default NotificationsConfiguration;
