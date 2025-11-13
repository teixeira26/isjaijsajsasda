import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';

import legalCasesActions from '#redux/LegalCases/actions';
import { hasAssignmentPermissions } from '#models/user';
import { getSlicedItems } from '#utils/array';

import { handleSearchList, mapAssigneesProps, trasnformData } from './utils';
import { MAX_ASSIGNEES } from './components/Assignees/constants';

export const useUpdateLegalCase = () => {
  const dispatch = useDispatch();
  const { id } = useParams();
  const [data, setData] = useState({});

  useEffect(() => {
    // TODO: Update assignment instead of legal case [UBUNTU-1254]
    dispatch(legalCasesActions.updateLegalCase({ id, ...trasnformData(data) }));
  }, [data]);

  const updateData = (name, option) =>
    setData(prevValues => ({
      ...prevValues,
      [name]: option
    }));

  return {
    updateData
  };
};

export const useFileInformation = (assignees, credentials, assigneePermission) => {
  const currentUser = useSelector(state => state.auth.currentUser);
  const hasPermission = assigneePermission || hasAssignmentPermissions(currentUser, credentials);
  const fileAssignees = mapAssigneesProps(assignees);
  const assigneesDisplayed = getSlicedItems(fileAssignees, MAX_ASSIGNEES);
  return {
    fileAssignees,
    assigneesDisplayed,
    hasPermission
  };
};

export const useFindModal = () => {
  const [findAssignee, setFindAssignee] = useState(false);
  const [findCredential, setFindCredential] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const handleAssign = () => handleSearchList(disabled, findAssignee, setFindAssignee);
  const handleFindCredential = () => handleSearchList(disabled, findCredential, setFindCredential);
  const handleClickOutside = () => {
    setDisabled(true);
    setFindAssignee(false);
    setFindCredential(false);
  };
  return {
    setDisabled,
    findAssignee,
    findCredential,
    handleAssign,
    handleFindCredential,
    handleClickOutside
  };
};
