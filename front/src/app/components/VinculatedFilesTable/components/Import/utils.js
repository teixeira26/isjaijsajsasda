import i18next from 'i18next';

import { ReactComponent as Clock } from '#assets/clock.svg';
import { ReactComponent as Imported } from '#assets/imported.svg';
import loading from '#assets/lottie-animations/loading.json';
import check from '#assets/lottie-animations/check.json';
import IconButton from '#components/IconButton';
import { shouldShowImportComponent } from '#models/cases';
import { IMPORT_STATES } from '#constants/legalCases';
import Loading from '#components/LoadingWrapper/components/Loading/index';
import ImportFail from '#components/ImportFail';
import {
  CHECK_ANIMATION_SIZE,
  LOADING_ANIMATION_SIZE
} from '#components/PJNTable/components/PJNRow/components/Import/constants';

import { IMPORT_COMPONENTS_IDS } from './constants';
import styles from './styles.module.scss';

export const getComponent = ({ isImported, importState, importFile, cancelImport, label }) => {
  const components = [
    {
      id: IMPORT_COMPONENTS_IDS.LOADING,
      Component: Loading,
      componentProps: {
        animation: loading,
        lottieStyle: {
          height: LOADING_ANIMATION_SIZE,
          width: LOADING_ANIMATION_SIZE,
          margin: '0'
        }
      },
      importState: IMPORT_STATES.LOADING
    },
    {
      id: IMPORT_COMPONENTS_IDS.SCHEDULED,
      Component: IconButton,
      componentProps: {
        children: <Clock className={styles.clockIcon} />,
        label: i18next.t('Buttons:waiting')
      },
      importState: IMPORT_STATES.SCHEDULED
    },
    {
      id: IMPORT_COMPONENTS_IDS.FAILED,
      Component: ImportFail,
      componentProps: {
        onRetry: importFile,
        onCancel: cancelImport
      },
      importState: IMPORT_STATES.FAILED
    },
    {
      id: IMPORT_COMPONENTS_IDS.SUCCESS,
      Component: Loading,
      componentProps: {
        animation: check,
        lottieStyle: {
          height: CHECK_ANIMATION_SIZE,
          width: CHECK_ANIMATION_SIZE,
          margin: '0'
        },
        loop: false
      },
      importState: IMPORT_STATES.SUCCESS
    },
    {
      id: IMPORT_COMPONENTS_IDS.IMPORTED,
      Component: () => (
        <IconButton label={label}>
          <Imported />
        </IconButton>
      ),
      importState: IMPORT_STATES.PENDING,
      showWhenImported: true
    }
  ];
  return components.find(component => shouldShowImportComponent({ component, importState, isImported }));
};
