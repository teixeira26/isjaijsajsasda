import i18next from 'i18next';
import { useSelector } from 'react-redux';
import { useState } from 'react';

import LoadingWrapper from '#components/LoadingWrapper';
import Tabs from '#components/Tabs';

import WorkspaceHeader from './components/WorkspaceHeader';
import { TABS, TABS_IDS } from './constants';
import AbandonWorkspaceModal from './components/Modals/AbandonWorkspaceModal';
import { getTabComponents } from './utils';

function Workspace() {
  const [selectedTab, setSelectedTab] = useState(TABS_IDS.MEMBERS);
  const { currentWorkspaceLoading, credentialsOfWorkspace } = useSelector(state => state?.workspaces);
  return (
    <div className="m-12 mt-18">
      <LoadingWrapper loading={currentWorkspaceLoading}>
        <div className="flex h-full w-full flex-col">
          <h className="relative font-barlow text-2xl font-bold leading-6 after:absolute after:-bottom-1 after:left-0 after:h-1 after:w-11 after:bg-primary-200">
            {i18next.t('Workspace:title')}
          </h>
          <WorkspaceHeader />
          <Tabs
            tabs={TABS}
            selectedTab={selectedTab}
            setSelectedTab={setSelectedTab}
            containerClassName="grid grid-cols-4"
          />
          <div className="w-full min-w-fit bg-table-row px-6 py-12">
            {getTabComponents(credentialsOfWorkspace)?.[selectedTab]}
          </div>
        </div>
      </LoadingWrapper>
      <AbandonWorkspaceModal />
    </div>
  );
}

export default Workspace;
