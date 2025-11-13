import i18next from 'i18next';
import { func } from 'prop-types';
import { useMemo } from 'react';

import { isHidden, isNotFound } from '#models/publicSearch';
import { MODALS } from '#redux/Modal/constants';
import CustomModal from '#components/CustomModal';
import FormWrapper from '#components/FormWrapper';
import { headValues as headValuesPropTypes } from '#components/BasicTable/propTypes';
import StyledButton from '#components/StyledButton';

import styles from './styles.module.scss';
import { getButtons, getPublicImportFormFields, getResultComponent } from './utils';
import { RESULT_TO_PROPS } from './constants';
import { usePublicFileImport } from './hooks';
import SearchingFile from './components/SearchingFile';

function PublicFileImportModal({ setSelectedFile, getFiles, headValues }) {
  const { legalCase, loadingSearch, loadingAdd, handleSubmit, onClick, handleCloseModal, status } =
    usePublicFileImport({
      setSelectedFile,
      getFiles,
      headValues
    });
  const { topText, bottomText, buttonText, icon } = useMemo(() => RESULT_TO_PROPS[status] || {}, [status]);

  const ResultComponent = getResultComponent({ status, legalCase, topText, bottomText, icon });

  // Debug: Log component state
  console.log('🔧 MODAL COMPONENT - Current props:', {
    loadingSearch,
    status,
    'legalCase.id': legalCase?.id,
    'isHidden(status)': isHidden(status),
    shouldShowBottom: !isHidden(status) || loadingSearch,
    shouldShowSearching: loadingSearch
  });

  return (
    <CustomModal modal={MODALS.ADD_PUBLIC_FILE} className={styles.modalContainer} onClose={handleCloseModal}>
      <div className={styles.container}>
        <span className={styles.modalTitle}>{i18next.t('PublicFileImport:addPublicCase').toUpperCase()}</span>
        <FormWrapper
          formContainerClassName={styles.formContainer}
          onSubmit={handleSubmit}
          getButtons={getButtons(loadingSearch)}
          getComponents={getPublicImportFormFields}
          getDefaultValues={() => ({})}
        />
        {(!isHidden(status) || loadingSearch) && (
          <div className={styles.bottomContainer}>
            <div className="mb-6 mt-3 w-full border-b border-neutral-300" />
            {loadingSearch ? (
              <>
                {console.log('🔧 RENDERING: SearchingFile component')}
                <SearchingFile />
              </>
            ) : (
              <>
                {console.log('🔧 RENDERING: ResultComponent')}
                <ResultComponent />
              </>
            )}
            {!isNotFound(status) && !loadingSearch && (
              <StyledButton className="!w-[180px]" onClick={onClick(legalCase?.id)} loading={loadingAdd}>
                {buttonText}
              </StyledButton>
            )}
          </div>
        )}
      </div>
    </CustomModal>
  );
}

PublicFileImportModal.propTypes = {
  getFiles: func,
  headValues: headValuesPropTypes,
  setSelectedFile: func
};

export default PublicFileImportModal;
