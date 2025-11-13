import { PJN_LEAVE_NOTE_EVENT } from '#constants/legalCases';
import WorkspaceActions from '#redux/Workspace/actions';

import ImportLoading from './components/ImportLoading';
import NoFiles from './components/NoFiles';
import styles from './styles.module.scss';

export const addStyleToHeaders = headers => headers.map(header => ({ ...header, className: styles.header }));

export const getNoCredentialsComponent = isImporting => (isImporting ? ImportLoading : NoFiles);

export const getUnarchivedQuery = () => ({
  or: [{ isArchived: false }, { isArchived: { $exists: false } }]
});

export const connectToPusherLeaveNoteEvent = (pusherChannel, dispatch, pusher) => {
  pusher.unsubscribe(pusherChannel);
  const channel = pusher.subscribe(pusherChannel);
  channel.bind(PJN_LEAVE_NOTE_EVENT, () => dispatch(WorkspaceActions.getCurrentWorkspace(null, false)));
};
