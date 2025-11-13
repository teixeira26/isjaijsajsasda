import i18next from 'i18next';
import { bool, func, string } from 'prop-types';

import ImportIcon from '#components/ImportIcon';

import { getComponent } from './utils';

function Import({ isImported, importState, importFile, cancelImport, ...props }) {
  const { Component, componentProps, id } = getComponent({
    isImported,
    importState,
    importFile,
    cancelImport,
    label: i18next.t('Buttons:imported')
  });

  return (
    <ImportIcon isImported={isImported} importState={importState} importFile={importFile} {...props}>
      <Component key={id} {...componentProps} />
    </ImportIcon>
  );
}

Import.propTypes = {
  cancelImport: func,
  importFile: func,
  importState: string,
  isImported: bool
};

export default Import;
