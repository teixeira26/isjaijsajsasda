import i18next from 'i18next';
import { bool, func, string } from 'prop-types';
import { useEffect } from 'react';
import cn from 'classnames';

import { ReactComponent as AddIcon } from '#assets/add.svg';
import { ReactComponent as CloseIcon } from '#assets/close2.svg';
import Button from '#components/Button';
import StyledButton from '#components/StyledButton';
import { BUTTON_SIZES } from '#components/StyledButton/constants';

import styles from './styles.module.scss';

function PublicFileImportButton({
  onClick,
  loadingCases,
  hasStartedImporting,
  setHasStartedImporting,
  importCasesError,
  setTooltip,
  isTooltipOpen
}) {
  useEffect(() => {
    if (hasStartedImporting && !loadingCases && !importCasesError) {
      setTooltip(true);
    }
    setHasStartedImporting(loadingCases);
  }, [loadingCases]);

  return (
    <div className={styles.container}>
      {isTooltipOpen && (
        <div
          className={cn(
            'absolute -top-24 right-0 m-0 flex h-22 w-80 flex-row items-start justify-center rounded bg-neutral-700 p-3',
            'after:absolute after:left-[50%] after:top-full after:-ml-1 after:border-4 after:border-solid after:border-x-transparent after:border-b-transparent after:border-t-neutral-700 after:content-[""]'
          )}>
          <span className={styles.tooltipText}>{i18next.t('PublicFileImport:importExtraCases')}</span>
          <Button onClick={() => setTooltip(false)}>
            <CloseIcon className={styles.closeIcon} />
          </Button>
        </div>
      )}
      <StyledButton className="!w-60" onClick={onClick} Icon={AddIcon} size={BUTTON_SIZES.SMALL}>
        {i18next.t('PublicFileImport:addPublicCase')}
      </StyledButton>
    </div>
  );
}

PublicFileImportButton.propTypes = {
  hasStartedImporting: bool,
  importCasesError: string,
  isTooltipOpen: bool,
  loadingCases: bool,
  setHasStartedImporting: func,
  setTooltip: func,
  onClick: func
};

PublicFileImportButton.defaultProps = {
  onClick: () => null
};

export default PublicFileImportButton;
