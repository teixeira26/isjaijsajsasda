import i18next from 'i18next';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { push } from 'connected-react-router';

import { ReactComponent as Maintenance } from '#assets/maintenance.svg';
import { ROUTES } from '#constants/routes';
import LoadingWrapper from '#components/LoadingWrapper';
import settingsActions from '#redux/Settings/actions';
import { useMount } from '#hooks/useMount';

function ErrorScreen() {
  const dispatch = useDispatch();
  const serverError = useSelector(state => state.settings.serverError);
  const [loading, setLoading] = useState(true);

  useMount(() => {
    if (serverError) {
      setLoading(false);
      dispatch(settingsActions.setServerError(false));
    } else {
      dispatch(push(ROUTES.HOME.path));
    }
  });

  return (
    <div className="flex h-screen flex-col items-center justify-center gap-5 bg-neutral-200">
      <LoadingWrapper loading={loading}>
        <Maintenance />
        <h2 className="text-center font-barlow text-2xl font-bold text-neutral-700">
          {i18next.t('ErrorScreen:maintenance')}
        </h2>
        <p className="text-center text-base font-normal text-neutral-700">
          {i18next.t('ErrorScreen:weAreWorking')}
          <br />
          {i18next.t('ErrorScreen:pleaseComeBack')}
        </p>
      </LoadingWrapper>
    </div>
  );
}

export default ErrorScreen;
