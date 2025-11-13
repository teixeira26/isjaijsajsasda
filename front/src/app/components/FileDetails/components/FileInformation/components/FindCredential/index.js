import { bool, func, string } from 'prop-types';
import i18next from 'i18next';

import SearchList from '../SearchList';

import { assigneesPropType } from '#propTypes/file';

import { getSections } from './utils';

function FindCredential({ onClose, hasPermission, credentials, ...props }) {
  return (
    <SearchList
      searchPlaceholder={i18next.t('FileDetails:searchCredential')}
      disabled={!hasPermission}
      sections={getSections(credentials)}
      onClose={onClose}
      {...props}
    />
  );
}

FindCredential.propTypes = {
  containerClassName: string,
  credentials: assigneesPropType,
  hasPermission: bool,
  legalCaseId: string,
  onClose: func
};

export default FindCredential;
