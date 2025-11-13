import { func } from 'prop-types';

import Row from '#components/Row';
import { notification } from '#propTypes/notifications';
import { defaultFunction } from '#utils/functions';
import { useFindModal } from '#components/FileDetails/components/FileInformation/hooks';
import FindAssignee from '#components/FileDetails/components/FileInformation/components/FindAssignee';
import FindCredential from '#components/FileDetails/components/FileInformation/components/FindCredential';
import { assigneesPropType, credentialsPropType } from '#propTypes/file';

import { getCardRowItems } from './utils';

function CardRow({ date, number, cover, pdfUrl, credentials, assignees, isImported, ...rowProps }) {
  const {
    setDisabled,
    findAssignee,
    findCredential,
    handleAssign,
    handleFindCredential,
    handleClickOutside
  } = useFindModal();

  const rowItems = getCardRowItems({
    date,
    number,
    cover,
    pdfUrl,
    assignees,
    credentials,
    isImported,
    handleAssign,
    handleFindCredential
  });

  return (
    <>
      <Row rowItems={rowItems} {...rowProps} />
      <FindAssignee
        isOpen={findAssignee}
        setDisabled={setDisabled}
        onClose={handleClickOutside}
        hasPermission={false}
        assignees={assignees}
        onlyAssigneesSection
        containerClassName="-mt-6 ml-20"
      />
      <FindCredential
        isOpen={findCredential}
        setDisabled={setDisabled}
        onClose={handleClickOutside}
        credentials={credentials}
        containerClassName="-mt-6 ml-[432px]"
      />
    </>
  );
}

CardRow.propTypes = {
  ...notification,
  assignees: assigneesPropType,
  credentials: credentialsPropType,
  getFiles: func
};

CardRow.defaultProps = {
  getFiles: defaultFunction
};

export default CardRow;
