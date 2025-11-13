import { useEffect, useState, useMemo, useRef } from 'react';
import { isObject } from '@Zerf-dev/utils';

import { ORDER } from '#constants/order';
import { useFavouriteCases } from '#hooks/useFavouriteCases';
import { getOrder, buildSearchQuery } from '#models/query';
import { buildFilterQuery } from '#components/FilterButton/utils';
import { useFilter } from '#components/FilterButton/hooks';
import { getObjectsValues, reverseObjectOrder } from '#utils/object';
import { useFilters } from '#components/Filters/hooks';

import { filterByAssigned, filterByFavourites, getInitialState } from './utils';

export const useObject = (defaultValue = {}) => {
  const [values, setValues] = useState(defaultValue);

  const removeValues = () => setValues({});

  const exists = id => !!values[id];

  const insert = (id, value) =>
    !exists(id) &&
    setValues(prevValues => ({
      ...prevValues,
      [id]: value
    }));

  const objectUpdate = (prevValues, updatedValues = {}) =>
    isObject(updatedValues)
      ? {
          ...prevValues,
          ...updatedValues
        }
      : updatedValues(prevValues);

  const update = (id, newValue) =>
    exists(id) &&
    setValues(prevValues => ({
      ...prevValues,
      [id]: objectUpdate(prevValues[id], newValue)
    }));

  const updateAll = newValue =>
    setValues(prevValue =>
      Object.entries(prevValue).reduce(
        (acc, [key, value]) => ({
          ...acc,
          [key]: objectUpdate(value, newValue)
        }),
        {}
      )
    );

  const areAllValues = predicate =>
    Object.values(values).length > 0 && Object.values(values).every(predicate);

  const areSomeValue = predicate => {
    const validValues = Object.values(values).filter(predicate).length;
    return validValues > 0 && validValues < Object.values(values).length;
  };

  return {
    values,
    setValues,
    removeValues,
    insert,
    update,
    updateAll,
    exists,
    areAllValues,
    areSomeValue
  };
};

export const useSortValues = (headers, initialOrder) => {
  const { values, setValues } = useObject(initialOrder || getInitialState(headers, ORDER.DESC));

  const getFieldOrder = key => values[key] || ORDER.DESC;

  const sortColumn = key =>
    setValues({
      [key]: getOrder(getFieldOrder(key))
    });

  return {
    columnOrdering: values,
    sortColumn,
    getFieldOrder
  };
};

export const useSelectRows = ({ page, currentFavouriteCases, setCurrentFavouriteCases }) => {
  const { values: rows, insert, update, updateAll, areAllValues, areSomeValue, removeValues } = useObject();

  const selectedRowsIds = useMemo(
    () => Object.entries(rows).reduce((acc, [key, value]) => (value?.isSelected ? [...acc, key] : acc), []),
    [rows]
  );

  const { setFavourite, areAllFavourites } = useFavouriteCases(
    selectedRowsIds,
    currentFavouriteCases,
    setCurrentFavouriteCases
  );

  useEffect(() => {
    removeValues();
  }, [page]);

  const registerRow = id =>
    insert(id, {
      isSelected: false
    });

  const selectElement = id =>
    update(id, prevValue => ({
      isSelected: !prevValue.isSelected
    }));

  const isSelected = id => rows[id]?.isSelected;

  const areSomeSelected = () => areSomeValue(value => value.isSelected);

  const areAllSelected = () => areAllValues(value => value.isSelected);

  const areAllUnselected = () => areAllValues(value => !value.isSelected);

  const unselectAll = () =>
    updateAll({
      isSelected: false
    });

  const selectAll = () =>
    updateAll({
      isSelected: true
    });

  return {
    areAllSelected,
    areAllUnselected,
    areSomeSelected,
    isSelected,
    registerRow,
    selectElement,
    unselectAll,
    selectAll,
    rows,
    setFavourite,
    areAllFavourites
  };
};

export const useSearchAndFilter = ({ getFiles, filters, searchValues, columnOrdering, page }) => {
  const [searchValue, setSearchValue] = useState('');
  const { values, addValue, getValue, isChecked, removeValue, onSelect } = useFilter(filters);

  const handleGetFiles = onSuccess => {
    const { _id, ...filterValues } = values;
    getFiles(
      {
        ...(page && { page }),
        sortQuery: columnOrdering ? reverseObjectOrder(columnOrdering) : null,
        filterQuery: buildFilterQuery(filterValues),
        searchQuery: searchValue && buildSearchQuery(searchValues?.values, searchValue)
      },
      onSuccess,
      filterByFavourites(_id),
      filterByAssigned(_id)
    );
  };

  const onFilterChange = useFilters(handleGetFiles, removeValue);

  const mappedOptions = useMemo(() => getObjectsValues(values), [values]);

  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    handleGetFiles();
  }, [values]);

  return {
    values,
    searchValue,
    mappedOptions,
    addValue,
    getValue,
    isChecked,
    removeValue,
    onSelect,
    setSearchValue,
    handleGetFiles,
    onFilterChange
  };
};
