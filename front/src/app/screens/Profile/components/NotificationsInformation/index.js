import i18next from 'i18next';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { Fragment } from 'react';

import NotificationsBullets from './components/NotificationsBullets';
import { getConfigurationsComponents } from './utils';
import { BULLETS } from './constants';
import { mapDefaultValues } from './mappers';

function NotificationsInformation() {
  const dispatch = useDispatch();
  const currentUser = useSelector(state => state.auth.currentUser);
  const formProps = useForm({
    mode: 'onSubmit',
    defaultValues: mapDefaultValues(currentUser?.role?.roleFields)
  });

  return (
    <div className="mb-14 flex flex-row items-start">
      <div className="flex w-72 flex-col">
        <h3 className="font-neutral-700 h-9 text-xl font-bold">{i18next.t('Profile:notifications')}</h3>
        {BULLETS.map(({ id }) => (
          <NotificationsBullets
            key={id}
            bullet={i18next.t(`Profile:${id}bullet`)}
            textBold={i18next.t(`Profile:${id}textBold`)}
            textNormal={i18next.t(`Profile:${id}textNormal`)}
            finalText={i18next.t(`Profile:${id}finalText`)}
          />
        ))}
      </div>
      <form className="ml-1 grid gap-y-6">
        {getConfigurationsComponents(dispatch).map(({ id, Component, ...props }) => (
          <Fragment key={id}>
            <div className="w-full">{!!Component && <Component {...props} {...formProps} />}</div>
          </Fragment>
        ))}
      </form>
    </div>
  );
}

export default NotificationsInformation;
