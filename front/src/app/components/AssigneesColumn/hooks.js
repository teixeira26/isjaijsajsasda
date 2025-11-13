import { useDispatch, useSelector } from 'react-redux';
import { useMemo } from 'react';
import i18next from 'i18next';

import { isEmptyElement, mapArray } from '#utils/array';
import CasesActions from '#redux/LegalCases/actions';

export const useAssignees = (assignees, isImported, fileId) => {
  const dispatch = useDispatch();
  const assigneesError = useSelector(state => state.cases.assigneesError);
  const currentUser = useSelector(state => state.auth.currentUser);
  const userAssignation = isEmptyElement(assignees)
    ? null
    : assignees?.find(({ id }) => id === currentUser.id);

  const userAssignationArray = useMemo(
    () =>
      mapArray([userAssignation], item => ({
        name: item?.name,
        surname: item?.surname,
        picture: item?.picture,
        ...item
      })),
    [userAssignation]
  );

  const assigneesAmount = useMemo(() => (isImported ? assignees?.length : '-'), [isImported, assignees]);
  const assigneesTooltip = useMemo(
    () => isImported && i18next.t(`FileDetails:${assigneesAmount ? 'seeAll' : 'noAssign'}`),
    [isImported, assigneesAmount]
  );

  const fileError = useMemo(
    () => (assigneesError ? assigneesError?.id === fileId && assigneesError?.error : false),
    [assigneesError]
  );

  const deleteFileError = () => {
    dispatch(CasesActions.setAssigneesError({ id: fileId, error: false }));
  };

  return {
    userAssignation,
    userAssignationArray,
    assigneesAmount,
    assigneesTooltip,
    fileError,
    deleteFileError
  };
};
