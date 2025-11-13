import { arrayOf, bool, func, shape, string } from 'prop-types';
import i18next from 'i18next';

import SearchList from '../SearchList';

import { assigneesPropType } from '#propTypes/file';

import { useFindAssignee } from './hooks';

function FindAssignee({
  onClose,
  hasPermission,
  assignees,
  legalCaseId,
  onlyAssigneesSection,
  customSections,
  ...props
}) {
  const { sections } = useFindAssignee({
    onClose,
    assignees,
    legalCaseId,
    onlyAssigneesSection
  });

  return (
    <SearchList
      searchPlaceholder={i18next.t('FileDetails:searchAssignee')}
      disabled={!hasPermission}
      sections={customSections || sections}
      onClose={onClose}
      {...props}
    />
  );
}

FindAssignee.defaultProps = {
  onlyAssigneesSection: false
};

FindAssignee.propTypes = {
  assignees: assigneesPropType,
  containerClassName: string,
  customSections: arrayOf(shape({})),
  hasPermission: bool,
  legalCaseId: string,
  onlyAssigneesSection: bool,
  onClose: func
};

export default FindAssignee;
