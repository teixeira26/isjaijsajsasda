import { func } from 'prop-types';
import { useDispatch } from 'react-redux';

import Row from '#components/Row';
import { notification } from '#propTypes/notifications';
import { defaultFunction } from '#utils/functions';
import { openNewWindow } from '#utils/window';
import notificationsActions from '#redux/Notifications/actions';
import { useDisableButtonWrapper } from '#hooks/useDisableButtonWrapper';

import { getNotificationRowItems } from './utils';

function NotificationRow({ id, date, number, cover, pdfUrl, pdfWasOpened, getFiles, ...rowProps }) {
  const dispatch = useDispatch();

  const handleOpen = useDisableButtonWrapper(() => {
    if (!pdfWasOpened) {
      dispatch(notificationsActions.putNotification({ id, getFiles, pdfWasOpened: !pdfWasOpened }));
    }
    openNewWindow(pdfUrl);
  });

  const rowItems = getNotificationRowItems({
    date,
    number,
    cover,
    pdfWasOpened,
    handleOpen
  });
  return <Row rowItems={rowItems} {...rowProps} />;
}

NotificationRow.propTypes = {
  ...notification,
  getFiles: func
};

NotificationRow.defaultProps = {
  getFiles: defaultFunction
};

export default NotificationRow;
