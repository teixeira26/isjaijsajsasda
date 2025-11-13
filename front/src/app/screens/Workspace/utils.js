import Credentials from '#components/Credentials';

import { TABS_IDS } from './constants';
import TabMembers from './components/TabMembers';

export const getTabComponents = workspaceCredentials => ({
  [TABS_IDS.MEMBERS]: <TabMembers />,
  [TABS_IDS.CREDENTIALS]: <Credentials credentials={workspaceCredentials} />
});
