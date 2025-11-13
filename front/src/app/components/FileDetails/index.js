import { useState } from 'react';
import { string } from 'prop-types';

import BackButton from '#components/BackButton';
import Tabs from '#components/Tabs';
import { fileDetails } from '#propTypes/file';
import { useQuery } from '#utils/query';

import Header from './components/Header';
import FileInformation from './components/FileInformation';
import WorkInProgress from './components/WorkInProgress';
import styles from './styles.module.scss';
import { TABS_ID } from './constants';
import { tabItems, tabComponents } from './utils';

function FileDetails({ file, legalCaseId }) {
  const [selectedTab, setSelectedTab] = useState(TABS_ID.ACTIONS);
  const actionIdQuery = useQuery().get('action') || '';
  const [actionId, setActionId] = useState(actionIdQuery);
  const components = tabComponents({
    actionId,
    setActionId,
    lastActionsUpdateDate: file?.lastActionsUpdateDate,
    ...file
  });
  return (
    <>
      <BackButton />
      <Header number={file?.number} />
      <FileInformation legalCaseId={legalCaseId} {...file} />
      <Tabs
        containerClassName={styles.tabsContainer}
        tabs={tabItems('Tabs')}
        selectedTab={selectedTab}
        setSelectedTab={setSelectedTab}
      />
      <div className={styles.container}>{components[selectedTab] || <WorkInProgress />}</div>
    </>
  );
}

FileDetails.propTypes = {
  file: fileDetails,
  legalCaseId: string
};

export default FileDetails;
