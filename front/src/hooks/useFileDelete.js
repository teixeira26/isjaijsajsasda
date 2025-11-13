import { useDispatch } from 'react-redux';

import legalCasesActions from '#redux/LegalCases/actions';

export const useDeleteFile = () => {
  const dispatch = useDispatch();

  const setFileToDelete = fileToDelete => {
    dispatch(legalCasesActions.deleteCase(fileToDelete));
  };

  return {
    setFileToDelete
  };
};
