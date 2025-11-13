import i18next from 'i18next';
import { func, string } from 'prop-types';

import Select from '#components/Select';
import { TYPE } from '#components/Select/constants';
import { EVIDENCE_TABLES_OPTIONS } from '#constants/SelectOptions/evidenceTables';

import styles from './styles.module.scss';
import { EVIDENCE_TABLES } from './constants';

function EvidenceTables({ selectedTable, setSelectedTable }) {
  return (
    <div className="mt-8">
      <Select
        label={i18next.t('EvidenceTables:groupName')}
        type={TYPE.SINGLE_OPTION}
        options={EVIDENCE_TABLES_OPTIONS}
        defaultValue={EVIDENCE_TABLES_OPTIONS[0]}
        selectClassName={styles.selectContainer}
        onSelect={setSelectedTable}
        optionsContainerClassName={styles.optionsContainer}
      />
      {EVIDENCE_TABLES?.[selectedTable]}
    </div>
  );
}

EvidenceTables.propTypes = {
  selectedTable: string,
  setSelectedTable: func
};

export default EvidenceTables;
