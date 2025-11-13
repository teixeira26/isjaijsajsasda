import i18next from 'i18next';
import { useState, Fragment } from 'react';
import { useParams } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';

import SearchBar from '#components/SearchBar';
import { queryBuilder } from '#models/query';
import LegalCasesActions from '#redux/LegalCases/actions';
import { CASES_TYPES, COLLECTIONS, LIST_FIELD_TYPE } from '#constants/legalCases';

import { getIntervenersTables } from './utils';
import Header from './components/Header';
import IntervenersTable from './components/IntervenersTable';
import styles from './styles.module.scss';

function IntervenersTables() {
  const [value, setValue] = useState('');
  const { id } = useParams();
  const dispatch = useDispatch();
  const { importExperts, importParticipants, importProsecutors } = useSelector(state => state.cases);

  const getFiles =
    (listFieldType, collection) =>
    (query = {}) =>
      dispatch(
        LegalCasesActions.getLegalCaseListField({
          id,
          caseType: CASES_TYPES.PJN_FILE,
          listFieldType,
          ...queryBuilder({ collection, ...query })
        })
      );

  const intervenersTables = getIntervenersTables({
    experts: importExperts,
    getExperts: getFiles(LIST_FIELD_TYPE.EXPERTS, COLLECTIONS.PJN_EXPERTS),
    participants: importParticipants,
    getParticipants: getFiles(LIST_FIELD_TYPE.PARTICIPANTS, COLLECTIONS.PJN_PARTICIPANTS),
    prosecutors: importProsecutors,
    getProsecutors: getFiles(LIST_FIELD_TYPE.PROSECUTORS, COLLECTIONS.PJN_PROSECUTORS),
    searchValue: value
  });

  return (
    <div className={styles.container}>
      <div className={styles.searchBarContainer}>
        <SearchBar value={value} onChange={setValue} placeholder={i18next.t('IntervenersTables:searchBar')} />
      </div>
      <div className={styles.tablesContainer}>
        {intervenersTables.map(({ id: tableId, title, name, ...tableProps }) => (
          <Fragment key={tableId}>
            <Header label={title} />
            <IntervenersTable {...tableProps} name={name} />
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export default IntervenersTables;
