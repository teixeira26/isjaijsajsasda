import { useDispatch } from 'react-redux';
import { useParams } from 'react-router';

import CasesActions from '#redux/LegalCases/actions';

import { getRequestParams } from './utils';

export const useImportEvidence = evidenceType => {
  const { id } = useParams();
  const dispatch = useDispatch();

  const getFiles = query =>
    dispatch(CasesActions.getEvidenceFiles(getRequestParams(id, evidenceType, query)));

  return { getFiles };
};
