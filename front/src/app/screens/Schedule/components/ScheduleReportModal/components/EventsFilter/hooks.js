import { useState, useEffect } from 'react';
import i18next from 'i18next';

import { useFormCheckboxGroup } from '#hooks/useFormCheckboxGroup';
import { getUniqueCases } from '#models/cases';

export const useEventsFilter = ({
  name,
  register,
  setValue,
  getValues,
  watch,
  events,
  clearErrors,
  control
}) => {
  const [searchValue, setSearchValue] = useState('');
  const [allSelected, setAllSelected] = useState(true);
  const legalCases = getUniqueCases(events.map(event => event.legalCase));
  const matchedLegalCases = legalCases.filter(legalCase =>
    legalCase?.caseType?.typeFields?.cover.toLowerCase().includes(searchValue.toLowerCase())
  );

  const getIds = cases => cases.map(legalCase => legalCase?.id);
  const anySelected = () => !!watch(name)?.length;
  const { areChecked, handleChange } = useFormCheckboxGroup({
    name,
    validation: {
      validate: () => anySelected() || i18next.t('ScheduleReport:noCaseSelected')
    },
    formProps: { register, setValue, getValues, watch, control }
  });

  const allChecked = areChecked(getIds(legalCases));
  const onCheckCase = id => {
    handleChange([id]);
    if (areChecked(getIds(legalCases)) && !allSelected) {
      setAllSelected(true);
    }
    if (allSelected) {
      setAllSelected(false);
    }
    clearErrors(name);
  };

  useEffect(() => {
    if (allSelected ? !allChecked : allChecked) {
      handleChange(getIds(legalCases));
    }
    clearErrors(name);
  }, [allSelected, events]);

  return {
    searchValue,
    setSearchValue,
    allSelected,
    setAllSelected,
    legalCases: matchedLegalCases,
    areChecked,
    onCheckCase
  };
};
