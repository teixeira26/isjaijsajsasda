import i18next from 'i18next';
import { useSelector } from 'react-redux';
import { useMemo, useState } from 'react';
import cn from 'classnames';
import { useHistory } from 'react-router';

import LoadingWrapper from '../LoadingWrapper';

import { useDisableButtonWrapper } from '#hooks/useDisableButtonWrapper';
import Table from '#components/Table';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';
import { isEmptyElement } from '#utils/array';
import { isCollaborator, getSubscription, isOwner } from '#models/workspace';
import { ROUTES } from '#constants/routes';
import { useSubscriptionStatus } from '#hooks/useSubscriptionStatus';
import { getSubscriptionProps } from '#screens/WorkspaceConfiguration/components/SubscriptionInformation/utils';
import Filters from '#components/Filters';

import { headers } from './components/PJNHeader/constants';
import { PAGE_SIZE, SEARCH_GROUP } from './constants';
import Row from './components/PJNRow';
import styles from './styles.module.scss';
import PublicFileImportButton from './components/PublicFileImportButton';
import { usePJNTable } from './hooks';
import { addStyleToHeaders, getNoCredentialsComponent } from './utils';
import EmptyFilesResult from './components/EmptyFilesResult';
import PJNTableModals from './components/PJNTableModals';

const PJNTable = () => {
  const {
    selectedCases,
    totalFiles,
    currentFavouriteCases,
    setCurrentFavouriteCases,
    setFileToImport,
    openPJNDeleteFileModal,
    cancelFileImport,
    openPublicFileModal,
    filters,
    getFiles,
    currentUser,
    currentCredentials,
    currentWorkspace,
    loading,
    selectedFile,
    setSelectedFile
  } = usePJNTable();
  const { closeModal } = useModal(MODALS.PJN_LOGIN_MODAL);
  const { importCases, importCasesError } = useSelector(state => state.cases);
  const [isImporting, setIsImporting] = useState(false);
  const [hasStartedImporting, setHasStartedImporting] = useState(false);
  const [publicImportTooltipOpen, setPublicImportTooltipOpen] = useState(false);

  const emptyComponent = useMemo(
    () => (isEmptyElement(currentCredentials) ? getNoCredentialsComponent(isImporting) : EmptyFilesResult),
    [currentCredentials, isImporting]
  );

  const onPublicFileImportButtonClick = useDisableButtonWrapper(() => openPublicFileModal());

  const { push } = useHistory();

  const handleSeePlans = () => {
    push(ROUTES.SUBSCRIPTION_PLANS.path);
  };

  const subscriptionStatus = useSubscriptionStatus(currentWorkspace);
  const subscription = useMemo(() => {
    if (currentWorkspace) {
      const { statusText } = getSubscriptionProps(currentWorkspace, subscriptionStatus);
      return getSubscription(subscriptionStatus, statusText, currentWorkspace);
    }
    return null;
  }, [currentWorkspace]);

  return (
    <LoadingWrapper loading={!currentUser || !currentWorkspace}>
      <div className={styles.container}>
        <p className={cn('font-barlow', styles.title)}>{i18next.t('PJNTable:title')}</p>
        <Table
          withFilterLabels
          tableHeaderClassName="!mt-2 !mb-3"
          tableContainerClassName="!mt-11"
          filterContainerClassName="w-4/5"
          itemClassName="flex flex-row justify-start items-center pl-3"
          Row={Row}
          headValues={addStyleToHeaders(headers)}
          className={styles.tableContainer}
          files={selectedCases}
          totalFiles={totalFiles}
          pageSize={PAGE_SIZE}
          filters={filters}
          FilterComponent={Filters}
          tableRowClassName={styles.tableRow}
          basicTableContainer={styles.basicTableContainer}
          setFileToImport={setFileToImport}
          openDeleteFileModal={openPJNDeleteFileModal}
          cancelFileImport={cancelFileImport}
          searchValues={SEARCH_GROUP}
          getFiles={getFiles}
          effectDependencies={[currentUser]}
          currentFavouriteCases={currentFavouriteCases}
          setCurrentFavouriteCases={setCurrentFavouriteCases}
          lastUpdateDate={currentUser?.lastUpdateDate}
          importedLegalCases={currentWorkspace?.importedCases?.length}
          extraButtons={() =>
            !isCollaborator(currentUser?.role?.type) && (
              <>
                <PublicFileImportButton
                  onClick={onPublicFileImportButtonClick}
                  loadingCases={isImporting}
                  hasStartedImporting={hasStartedImporting}
                  setHasStartedImporting={setHasStartedImporting}
                  importCasesError={importCasesError}
                  isTooltipOpen={publicImportTooltipOpen}
                  setTooltip={setPublicImportTooltipOpen}
                />
              </>
            )
          }
          selectedRow={selectedFile}
          hasImportedCases={!!importCases || importCasesError}
          getDataRowId={file => file.number}
          emptyComponent={emptyComponent}
          setIsImportingCases={setIsImporting}
          scrollToSelected
          rowAditionalProps={{
            importedCases: currentWorkspace?.importedCases
          }}
          filesLoading={loading}
          name={i18next.t('PJNTable:legalCases')}
          manualPagination
        />
      </div>
      <PJNTableModals
        setSelectedFile={setSelectedFile}
        setIsImporting={setIsImporting}
        getFiles={getFiles}
        headers={headers}
        closeLoginModal={closeModal}
        handleSeePlans={handleSeePlans}
        subscription={subscription}
        withActionButton={isOwner(currentUser?.role?.type)}
      />
    </LoadingWrapper>
  );
};

export default PJNTable;
