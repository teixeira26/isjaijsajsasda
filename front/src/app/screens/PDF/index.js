import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';
import i18next from 'i18next';
import { useEffect } from 'react';

import filesActions from '#redux/File/actions';
import { useMount } from '#hooks/useMount';
import { useURLQuery } from '#hooks/useURLQuery';
import MixpanelService from '#services/MixpanelService';
import { MIXPANEL_EVENTS } from '#constants/mixpanel';
import { currentDate } from '#utils/date';

import styles from './styles.module.scss';

function PDF() {
  const currentUser = useSelector(state => state.auth.currentUser);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const { imageUrl: pdfUrl, imageUrlError: pdfUrlError } = useSelector(state => state.s3);
  const query = useURLQuery();
  const { pdfName } = useParams();
  const dispatch = useDispatch();

  const entity = query.get('entity');
  const entityId = query.get('entityId');

  useMount(() =>
    dispatch(filesActions.getSignedUrl({ filename: pdfName, extension: 'pdf', entity, entityId }))
  );

  useEffect(() => {
    if (!pdfUrlError && pdfUrl) {
      MixpanelService.track(MIXPANEL_EVENTS.PDF_OPENED, {
        pdfId: entityId,
        pdfType: i18next.t(`Mixpanel:${entity}`),
        pdfOpenTimestamp: currentDate().toString(),
        userId: currentUser?.id,
        userSurname: currentUser?.surname,
        userEmail: currentUser?.email,
        workspaceId: currentUser?.workspace,
        workspaceName: currentWorkspace?.name
      });
    }
  }, [pdfUrl, pdfUrlError]);

  // TODO: update 404 screen when it is designed
  return (
    <div className={styles.fullScreen}>
      {pdfUrlError ? (
        <span className={styles.fullScreen}>{i18next.t('PDFScreen:pdfNotFound')}</span>
      ) : (
        <iframe src={pdfUrl} className={styles.fullScreen} />
      )}
    </div>
  );
}

export default PDF;
