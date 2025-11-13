import { number } from 'prop-types';
import i18next from 'i18next';
import { useSelector } from 'react-redux';
import { useMemo } from 'react';
import cn from 'classnames';

import { ReactComponent as Import } from '#assets/download.svg';
import { ReactComponent as ImportError } from '#assets/download-error.svg';
import { useSubscriptionStatus } from '#hooks/useSubscriptionStatus';
import { getSubscriptionProps } from '#screens/WorkspaceConfiguration/components/SubscriptionInformation/utils';
import { getSubscription } from '#models/workspace';

import { IMPORT_LIMIT } from './constants';

function ImportedCases({ importedCases }) {
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const subscriptionStatus = useSubscriptionStatus(currentWorkspace);
  const { statusText } = getSubscriptionProps(currentWorkspace, subscriptionStatus);
  const subscription = getSubscription(subscriptionStatus, statusText, currentWorkspace);
  const maxCases = useMemo(() => currentWorkspace?.maxCases, []);
  const { ImportIcon, textColor } = useMemo(() => {
    const hasLimitError = maxCases - importedCases <= IMPORT_LIMIT;
    return {
      ImportIcon: hasLimitError ? ImportError : Import,
      textColor: hasLimitError ? 'text-danger-300' : 'text-neutral-500'
    };
  }, [maxCases, importedCases]);

  return (
    <div className="flex flex-row items-center justify-end gap-x-1">
      <ImportIcon className="mr-1 h-4 w-4" />
      <span className={cn('mr-1 text-xs font-bold italic leading-5', textColor)}>{`${i18next.t(
        'Table:importedCases'
      )} - ${subscription}:`}</span>
      <span className={cn('text-xs leading-5', textColor)}>{` ${importedCases} / ${maxCases}`}</span>
    </div>
  );
}

ImportedCases.propTypes = {
  importedCases: number
};

export default ImportedCases;
