import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';

import FileDetails from '#components/FileDetails';
import LoadingWrapper from '#components/LoadingWrapper';
import legalCasesActions from '#redux/LegalCases/actions';

import styles from './styles.module.scss';

function File() {
  const dispatch = useDispatch();
  const { currentCase, currentCaseLoading } = useSelector(state => state.cases);
  const { id } = useParams();

  useEffect(() => {
    dispatch(legalCasesActions.getCaseById(id));
  }, [id]);

  return (
    <div className={styles.container}>
      <div className={styles.innerContainer}>
        <LoadingWrapper loading={currentCaseLoading}>
          <FileDetails file={currentCase} legalCaseId={id} />
        </LoadingWrapper>
      </div>
    </div>
  );
}

export default File;
