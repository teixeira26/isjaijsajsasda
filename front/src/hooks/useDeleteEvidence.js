import { useDispatch } from 'react-redux';
import { useParams } from 'react-router';

import legalCaseActions from '#redux/LegalCases/actions';

export const useDeleteEvidence = ({ evidenceId, getFiles }) => {
  const { id } = useParams();
  const dispatch = useDispatch();

  return () => dispatch(legalCaseActions.deleteEvidence({ legalCaseId: id, evidenceId, getFiles }));
};
